/* ============================================================
   services/authService.js · 认证与会话
   ------------------------------------------------------------
   职责：校验输入 → 调 repo → 维护会话 → 广播事件。
   会话存 sessionStorage（关闭标签页即失效），不持久化到 localStorage。
   ============================================================ */

import * as userRepo from '../data/userRepo.js';
import * as profileRepo from '../data/profileRepo.js';
import * as supabaseAuth from './supabaseAuth.js';
import { setSession, state, emit } from '../core/store.js';
import { hashPassword, is } from '../utils.js';
import { STORAGE_KEYS, ROLE, AUTH } from '../config.js';

const KEY = STORAGE_KEYS.session;

/* ---------- 会话持久化 ---------- */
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
  if (session && (!session.username || !session.role)) session = null;
  setSession(session);
  return session;
}

export function currentSession() {
  return state.session;
}

/* ---------- 第三方登录：把 Supabase 用户映射成本站会话 ----------
 * 昵称优先级：GitHub 用户名 > 邮箱前缀 > 手机号后四位
 * 角色：读 profiles 表；没建表 / 没记录 → 普通用户
 */
function displayNameOf(user) {
  const meta = user?.user_metadata || {};
  const nick = meta.user_name || meta.preferred_username || meta.full_name || meta.name;
  if (nick && String(nick).trim()) return String(nick).trim().slice(0, 20);
  if (user?.email) return String(user.email).split('@')[0].slice(0, 20);
  if (user?.phone) return '用户' + String(user.phone).slice(-4);
  return '用户' + String(user?.id || '').slice(0, 4);
}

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
    phone: user.phone || ''
  };
  persist(session);
  emit('auth:login', session);
  return session;
}

/* ---------- 手机号规范化（手机号就是账号名，统一存 11 位） ---------- */
export function normalizePhoneAccount(input) {
  let raw = String(input || '').replace(/[\s\-()]/g, '');
  if (raw.startsWith('+86')) raw = raw.slice(3);
  else if (raw.startsWith('0086')) raw = raw.slice(4);
  else if (raw.startsWith('86') && raw.length === 13) raw = raw.slice(2);
  return raw;
}

function assertPhone(phone) {
  if (!/^1[3-9]\d{9}$/.test(phone)) throw new Error('请输入正确的 11 位手机号');
}

/* ---------- 手机号 + 密码 登录 ---------- */
export async function loginByPhone(phone, password) {
  const account = normalizePhoneAccount(phone);
  assertPhone(account);
  if (!password) throw new Error('请输入密码');

  const found = await userRepo.findByCredentials(account, hashPassword(password));
  if (!found) throw new Error('手机号或密码错误；首次使用请点下方「用手机号注册」');

  persist({ username: found.username, role: found.role || ROLE.USER, method: 'phone' });
  emit('auth:login', found);
  return found;
}

/* ---------- 手机号 + 密码 注册 ---------- */
export async function registerByPhone(phone, password, confirm) {
  const account = normalizePhoneAccount(phone);
  assertPhone(account);
  if (!is.password(password)) throw new Error('密码至少 6 位');
  if (password !== confirm) throw new Error('两次输入的密码不一致');

  if (await userRepo.exists(account)) throw new Error('该手机号已注册，直接登录即可');

  await userRepo.create({ username: account, passHash: hashPassword(password), role: ROLE.USER });
  persist({ username: account, role: ROLE.USER, method: 'phone' });
  emit('auth:register', { username: account });
  return { username: account, role: ROLE.USER };
}

/* ---------- 邮箱验证码登录 ---------- */
export async function sendEmailCode(email) {
  const value = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) throw new Error('请输入正确的邮箱地址');
  await supabaseAuth.sendEmailOtp(value);
  return value;
}

export async function loginWithEmailCode(email, code) {
  const value = String(email || '').trim();
  const token = String(code || '').trim();
  if (!value) throw new Error('请输入邮箱地址');
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`请输入 ${AUTH.otpLength} 位数字验证码`);
  const sbSession = await supabaseAuth.verifyEmailOtp(value, token);
  return adopt(sbSession, 'email');
}

/* ---------- 手机号验证码登录 ---------- */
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

/* ---------- GitHub 登录（会跳转，回来后由 restoreSupabaseSession 收尾） ---------- */
export async function loginWithGithub() {
  await supabaseAuth.signInWithGithub();
}

/* ---------- 启动时恢复 Supabase 会话（GitHub 回跳 / 验证码登录刷新页面后） ---------- */
export async function restoreSupabaseSession() {
  try {
    const sbSession = await supabaseAuth.currentSession();
    if (!sbSession?.user) return null;
    const method = sbSession.user.app_metadata?.provider === 'github' ? 'github' : 'otp';
    return await adopt(sbSession, method);
  } catch (err) {
    console.warn('[auth] 恢复第三方会话失败:', err.message);
    return null;
  }
}

/* ---------- 登录 ---------- */
export async function login(username, password) {
  const name = String(username || '').trim();
  if (!name || !password) throw new Error('请输入账号和密码');

  const found = await userRepo.findByCredentials(name, hashPassword(password));
  if (!found) throw new Error('账号或密码错误');

  persist({ username: found.username, role: found.role || ROLE.USER });
  emit('auth:login', found);
  return found;
}

/* ---------- 注册 ---------- */
export async function register(username, password, confirm) {
  const name = String(username || '').trim();
  if (!is.username(name)) throw new Error('用户名需 3-20 位字母 / 数字 / 下划线');
  if (!is.password(password)) throw new Error('密码至少 6 位');
  if (password !== confirm) throw new Error('两次输入的密码不一致');

  if (await userRepo.exists(name)) throw new Error('该用户名已被注册');

  await userRepo.create({ username: name, passHash: hashPassword(password), role: ROLE.USER });
  persist({ username: name, role: ROLE.USER });
  emit('auth:register', { username: name });
  return { username: name, role: ROLE.USER };
}

/* ---------- 退出：两种会话一起清 ---------- */
export async function logout() {
  persist(null);
  await supabaseAuth.signOut();
  emit('auth:logout');
}

/* ---------- 修改自己的密码 ---------- */
export async function changePassword(oldPassword, newPassword, confirm) {
  const session = currentSession();
  if (!session) throw new Error('会话已失效，请重新登录');
  if (!is.password(newPassword)) throw new Error('新密码至少 6 位');
  if (newPassword !== confirm) throw new Error('两次输入的新密码不一致');

  const ok = await userRepo.verifyPassword(session.username, hashPassword(oldPassword));
  if (!ok) throw new Error('当前密码不正确');

  await userRepo.updatePassword(session.username, hashPassword(newPassword));
  emit('auth:password-changed');
}

/** 会话有效性校验：账号被删除 / 角色变更时同步更新本地会话 */
export function reconcileSession(users) {
  const session = currentSession();
  /* 只有写在 users 表里的账号（账号密码 / 手机号）能用这张表校验；
     邮箱、GitHub 走 Supabase Auth，不在这张表里 */
  if (!session) return;
  const inUsersTable = !session.method || session.method === 'password' || session.method === 'phone';
  if (!inUsersTable) return;
  const found = users.find((u) => u.username === session.username);
  if (!found) {
    logout();
    return;
  }
  if (found.role !== session.role) persist({ username: found.username, role: found.role });
}