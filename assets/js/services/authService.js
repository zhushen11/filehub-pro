/* ============================================================
   services/authService.js · 认证与会话（V5：身份统一交给 Supabase Auth）
   ------------------------------------------------------------
   为什么改：V4 的账号密码走本站 users 表，前端自己存哈希、自己比对，
   anon key 又能直读 users 表 —— 等于把密码哈希挂在公网。
   V5 让 Supabase Auth 做唯一的身份颁发者：
     · 账号密码 / 手机号+密码 → 映射成内部邮箱走 signInWithPassword（bcrypt 存储）
     · 邮箱验证码 / GitHub   → 原生 Supabase Auth
   profiles 表只存角色，由数据库触发器建档；缺表时降级为普通用户，不影响登录。
   ============================================================ */

import * as supabaseAuth from './supabaseAuth.js';
import { db } from '../data/client.js';
import * as profileRepo from '../data/profileRepo.js';
import { setSession, state, emit } from '../core/store.js';
import { is, toAccountEmail, normalizePhoneAccount } from '../utils.js';
import { STORAGE_KEYS, ROLE, AUTH } from '../config.js';

const KEY = STORAGE_KEYS.session;

/* ---------- 会话持久化（仅缓存展示用信息，真身份在 Supabase session 里） ---------- */
function persist(session) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
  setSession(session);
}

export function restoreSession() {
  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch {
    session = null;
  }
  /* V5 的会话一定带 Supabase uid；旧版（自建 users 表）缓存的会话一律失效，强制重新登录 */
  if (session && (!session.username || !session.role || !session.uid)) session = null;
  setSession(session);
  return session;
}

export function currentSession() {
  return state.session;
}

/* ---------- 账号 → 内部邮箱（实现统一在 utils，支持中文/拼音/数字/手机号） ---------- */
export { toAccountEmail, normalizePhoneAccount };

function assertPhone(phone) {
  if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('请输入正确的 11 位手机号');
}

/* ---------- 昵称 ---------- */
function displayNameOf(user) {
  const meta = user?.user_metadata || {};
  const nick = meta.user_name || meta.preferred_username || meta.full_name || meta.name;
  if (nick && String(nick).trim()) return String(nick).trim().slice(0, 20);
  if (user?.email) {
    /* 内部邮箱的本地部分就是用户名/手机号，直接当昵称更亲切 */
    return String(user.email).split('@')[0].slice(0, 20);
  }
  if (user?.phone) return '用户' + String(user.phone).slice(-4);
  return '用户' + String(user?.id || '').slice(0, 4);
}

/* ---------- 把 Supabase 用户映射成本站会话 ---------- */
async function adopt(sbSession, method) {
  const user = sbSession?.user;
  if (!user) throw new Error('登录失败：没有拿到用户信息');

  const profile = await profileRepo.findByAuthId(user.id);
  const role = profileRepo.roleOf(profile, AUTH.profileFallbackRole);
  const session = {
    username: (profile?.display_name || '').trim() || displayNameOf(user),
    role,
    method,
    uid: user.id,
    email: user.email || '',
    phone: user.phone || '',
    /* 建档时间：桌宠用它判断"新朋友"还是"老朋友" */
    createdAt: profile?.created_at || ''
  };
  persist(session);
  state.avatarCache = { uid: '', dataUrl: '' };
  emit('auth:login', session);
  return session;
}

/* ---------- 账号密码登录（用户名 / 手机号 / 邮箱 三合一） ---------- */
async function loginByAccount(account, password, method) {
  const email = toAccountEmail(account);
  if (!email) throw new Error('请输入账号');
  if (!password) throw new Error('请输入密码');
  if (String(password).length < 6) throw new Error('密码 6 位以上，只能用数字和字母');
  return adopt(await supabaseAuth.signInPassword(email, password), method);
}

export async function login(username, password) {
  return loginByAccount(username, password, 'password');
}

export async function loginByPhone(phone, password) {
  const account = normalizePhoneAccount(phone);
  assertPhone(account);
  return loginByAccount(account, password, 'phone');
}

/* ---------- 注册 ---------- */
async function signUpAccount(account, password, confirm, method) {
  const email = toAccountEmail(account);
  if (!email) throw new Error('请输入账号');
  if (!is.password(password)) throw new Error('密码 6 位以上，只能用数字和字母');
  if (password !== confirm) throw new Error('两次输入的密码不一致');

  /* 首选：由数据库函数直接建号并视为已验证，跳过"发确认邮件 → 无法登录"的坑。
     Supabase 的 Confirm email 开着时，signUp 会尝试发信、发不出就限流，
     注册永远走不通；这里改用 security definer 函数落库，注册即可登录。 */
  const { error } = await db.rpc('fh_register', {
    p_name: account,
    p_password: password,
    p_email: email
  });
  if (!error) {
    return adopt(await supabaseAuth.signInPassword(email, password), method);
  }

  const msg = String(error.message || '');
  if (/该账号已存在|already registered|duplicate/i.test(msg)) {
    throw new Error('这个账号已经被注册了，换一个名字吧');
  }
  if (/至少|不能为空/.test(msg)) throw new Error(msg);
  /* 函数还没部署（老项目）：回退到原生注册，行为与之前一致 */
  if (!/could not find the function|does not exist|schema cache|function .* not found/i.test(msg)) {
    throw new Error('注册失败：' + msg);
  }

  const result = await supabaseAuth.signUpPassword(email, password, account);
  if (!result?.session) {
    throw new Error('注册已提交，但需要邮箱确认才能登录。请在 Supabase 后台关闭 Confirm email，或改用「邮箱验证码」登录');
  }
  return adopt(result.session, method);
}

export async function register(username, password, confirm) {
  const name = String(username || '').trim();
  if (!is.username(name)) throw new Error('用户名需 3-20 位，可用中文 / 拼音字母 / 数字 / 下划线');
  return signUpAccount(name, password, confirm, 'password');
}

export async function registerByPhone(phone, password, confirm) {
  const account = normalizePhoneAccount(phone);
  assertPhone(account);
  return signUpAccount(account, password, confirm, 'phone');
}

/* ---------- 邮箱验证码 ---------- */
export async function sendEmailCode(email, requireQq = false) {
  const value = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) throw new Error('请输入正确的邮箱地址');
  if (requireQq && !/@qq\.com$/i.test(value)) throw new Error('注册请使用 QQ 邮箱（后缀 @qq.com）');
  if (value.endsWith(`@${AUTH.accountDomain}`) || value.endsWith(`@${AUTH.phoneDomain}`)) {
    throw new Error('请输入你自己的真实邮箱');
  }
  await supabaseAuth.sendEmailOtp(value);
  return value;
}

/** 注册发码前：邮箱已注册则拒绝（避免给老账号发码、进入顶替流程） */
export async function checkRegisterEmail(email) {
  const value = String(email || '').trim();
  if (await profileRepo.emailExists(value)) throw new Error('该邮箱已注册，请直接登录');
}

export async function loginWithEmailCode(email, code) {
  const value = String(email || '').trim();
  const token = String(code || '').trim();
  if (!value) throw new Error('请输入邮箱地址');
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`请输入 ${AUTH.otpLength} 位数字验证码`);
  const sbSession = await supabaseAuth.verifyEmailOtp(value, token);
  return adopt(sbSession, 'email');
}

/** 用本人绑定邮箱验证码验证身份并同步会话（找回密码用） */
export async function verifyOwnEmail(email, code) {
  const value = String(email || '').trim();
  const token = String(code || '').trim();
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`请输入 ${AUTH.otpLength} 位数字验证码`);
  const sbSession = await supabaseAuth.verifyEmailOtp(value, token);
  return adopt(sbSession, 'email');
}

/** 找回密码：邮箱验证码验证通过后直接重置为新密码（不保留原密码） */
export async function resetPasswordByEmail(email, code, next, confirm) {
  const value = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) throw new Error('请输入注册时的邮箱地址');
  if (!is.password(next)) throw new Error('新密码 6 位以上，只能用数字和字母');
  if (next !== confirm) throw new Error('两次输入的新密码不一致');
  await verifyOwnEmail(value, code);
  await supabaseAuth.updatePassword(next);
  emit('auth:password-changed');
}

/** 注册：QQ 邮箱验证码首次验证即自动建号，设置密码、写入昵称后自动登录 */
export async function registerWithEmailCode(email, code, nickname, password) {
  const value = String(email || '').trim();
  const token = String(code || '').trim();
  const nick = String(nickname || '').trim();
  const pass = String(password || '').trim();
  if (!is.username(nick)) throw new Error('用户名需 3-20 位，可用中文 / 拼音字母 / 数字 / 下划线');
  if (!/@qq\.com$/i.test(value)) throw new Error('注册请使用 QQ 邮箱（后缀 @qq.com）');
  if (!is.password(pass)) throw new Error('密码 6 位以上，只能用数字和字母');
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`请输入 ${AUTH.otpLength} 位数字验证码`);

  /* 注册前查重：邮箱或昵称已存在则拒绝，避免顶替已有账号 */
  const taken = await profileRepo.registrationTaken(value, nick);
  if (taken.email) throw new Error('该邮箱已注册，请直接登录');
  if (taken.name) throw new Error('这个昵称已被占用，换一个吧');

  const sbSession = await supabaseAuth.verifyEmailOtp(value, token);
  const user = sbSession?.user;
  if (user) {
    /* 兜底：若验证码对应的是已存在的老账号（已有档案），不覆盖其密码/昵称，退出并拒绝 */
    const existing = await profileRepo.findByAuthId(user.id);
    if (existing) {
      await supabaseAuth.signOut().catch(() => {});
      throw new Error('该邮箱已注册，请直接登录');
    }

    /* 新号：补写密码 / 昵称。关键步骤失败就清理刚建的半成品号并登出，
       不留「昵称=邮箱前缀、无密码」的脏号。 */
    const cleanupFresh = async () => {
      await profileRepo.deleteSelfFresh().catch(() => {});
      await supabaseAuth.signOut().catch(() => {});
    };
    const retry = async (fn) => {
      try { return await fn(); }
      catch (err) { await new Promise((r) => setTimeout(r, 300)); return await fn(); }
    };

    try {
      await retry(() => supabaseAuth.updatePassword(pass));
    } catch (err) {
      await cleanupFresh();
      throw new Error('注册未完成（密码未写入），请重新获取验证码后重试');
    }
    try {
      await retry(() => profileRepo.updateOwnDisplayName(user.id, nick));
    } catch (err) {
      await cleanupFresh();
      throw new Error('注册未完成（昵称未写入），请重新获取验证码后重试');
    }
    /* 昵称写进元数据是辅助项，失败不阻断登录 */
    await supabaseAuth.updateUserMetadata({ user_name: nick }).catch(() => {});
  }
  return adopt(sbSession, 'email');
}

/* ---------- 手机号短信验证码（默认关，需配短信服务商） ---------- */
export async function sendPhoneCode(phone) {
  const value = supabaseAuth.normalizePhone(phone);
  if (!/^\+\d{6,15}$/.test(value)) throw new Error('请输入正确的手机号（国内 11 位可直接填）');
  await supabaseAuth.sendPhoneOtp(value);
  return value;
}

export async function loginWithPhoneCode(phone, code) {
  const token = String(code || '').trim();
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`请输入 ${AUTH.otpLength} 位数字验证码`);
  const sbSession = await supabaseAuth.verifyPhoneOtp(phone, token);
  return adopt(sbSession, 'phone');
}

/* ---------- GitHub OAuth（跳转后由 restoreSupabaseSession 收尾） ---------- */
export async function loginWithGithub() {
  await supabaseAuth.signInWithGithub();
}

/* ---------- 启动时恢复 Supabase 会话 ---------- */
export async function restoreSupabaseSession() {
  try {
    const sbSession = await supabaseAuth.currentSession();
    if (!sbSession?.user) {
      /* 本地 sessionStorage 可能残留旧登录态，但 SDK 会话已过期/被清：
         对齐一次，清掉残留，避免界面显示已登录、写操作却以匿名身份被 RLS 拒 */
      if (state.session) {
        persist(null);
        state.avatarCache = { uid: '', dataUrl: '' };
        emit('auth:logout');
      }
      return null;
    }
    const provider = sbSession.user.app_metadata?.provider;
    const method = provider === 'github' ? 'github' : 'email';
    return await adopt(sbSession, method);
  } catch (err) {
    console.warn('[auth] 恢复会话失败:', err.message);
    return null;
  }
}

/* ---------- 监听 SDK 会话失效：token 被撤销/过期后自动清本地残留登录态 ---------- */
let watcherBound = false;
export function watchSession() {
  if (watcherBound) return;
  watcherBound = true;
  supabaseAuth.onAuthStateChange((event, session) => {
    const signedOut = event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session?.user);
    if (!signedOut || !state.session) return;
    persist(null);
    state.avatarCache = { uid: '', dataUrl: '' };
    emit('auth:logout');
  });
}

/* ---------- 退出 ---------- */
export async function logout() {
  persist(null);
  state.avatarCache = { uid: '', dataUrl: '' };
  await supabaseAuth.signOut();
  emit('auth:logout');
}

/* ---------- 改密码（Supabase 侧真正生效，前端不再存哈希） ---------- */
export async function changePassword(oldPassword, newPassword, confirm) {
  const session = currentSession();
  if (!session) throw new Error('会话已失效，请重新登录');
  if (!is.password(newPassword)) throw new Error('新密码 6 位以上，只能用数字和字母');
  if (newPassword !== confirm) throw new Error('两次输入的新密码不一致');

  /* 内部邮箱账号先验旧密码，避免会话被劫持后直接改密 */
  if (session.email && session.method !== 'github' && session.method !== 'email') {
    await supabaseAuth.signInPassword(session.email, oldPassword);
  }
  await supabaseAuth.updatePassword(newPassword);
  emit('auth:password-changed');
}

/** 兼容旧调用：角色变化由 profiles 决定，这里只对齐本地缓存 */
export function reconcileSession(profiles = []) {
  const session = currentSession();
  if (!session || !session.uid) return;
  const mine = profiles.find((p) => p.id === session.uid);
  if (mine && mine.role && mine.role !== session.role) {
    persist({ ...session, role: mine.role });
  }
}
