/* ============================================================
   services/supabaseAuth.js · Supabase Auth 薄封装
   ------------------------------------------------------------
   只做三件事：调 SDK、把英文错误翻成人话、统一返回值。
   业务规则（角色、会话、界面跳转）不在这里。
   ============================================================ */

import { db } from '../data/client.js';
import { AUTH } from '../config.js';

/* ---------- 错误翻译 ---------- */
const DICT = [
  [/phone_provider_disabled|unsupported phone provider|phone.*(not enabled|disabled)/i, '手机号登录未开通：需要先在 Supabase 后台绑定短信服务商'],
  [/sms.*not (configured|enabled)/i, '短信服务未配置：请先在 Supabase 后台绑定短信服务商'],
  [/email.*(not enabled|disabled)|email provider/i, '邮箱登录未开通：请在 Supabase 后台开启 Email 登录'],
  [/unsupported provider|provider is not enabled/i, '该登录方式未在 Supabase 后台开启（GitHub 需要先在 Auth → Providers 里配置）'],
  [/rate limit|too many|over_email_send_rate_limit|over_sms_send_rate_limit/i, '邮件发送达到上限（服务端限流），请隔一会儿再试；持续受限需在 Supabase 后台配置自定义 SMTP 邮箱'],
  [/token has expired|invalid.*(otp|token)|otp_expired/i, '验证码错误或已过期，请重新获取'],
  [/redirect(_uri| url)?/i, '回跳地址未授权：请把本站域名加入 Supabase 的 Redirect URLs'],
  [/invalid login credentials/i, '账号或密码错误'],
  [/email not confirmed/i, '账号还没确认邮箱。请在 Supabase 后台关闭 Confirm email，或改用邮箱验证码登录'],
  [/error sending (confirmation|email)|smtp|mailer/i, '注册需要邮件确认，但确认信发不出去。请到 Supabase → Authentication → Sign In / Providers → Email 关闭 Confirm email 后再试'],
  [/user already registered/i, '该邮箱已注册'],
  [/password should be at least/i, '密码长度不足'],
  [/signups? not allowed/i, '当前项目关闭了注册，请在 Supabase 后台打开'],
  [/network|fetch failed|failed to fetch/i, '网络异常：请检查网络后重试']
];

export function translate(err) {
  const raw = String(err?.message || err || '未知错误');
  for (const [re, msg] of DICT) if (re.test(raw)) return msg;
  return raw;
}

function fail(err, label) {
  const e = new Error(translate(err));
  e.cause = err;
  e.label = label;
  return e;
}

/* ---------- 手机号规范化：国内号码自动补 +86 ---------- */
export function normalizePhone(input) {
  let phone = String(input || '').replace(/[\s\-()]/g, '');
  if (!phone) return '';
  if (phone.startsWith('+')) return phone;
  if (phone.startsWith('00')) return '+' + phone.slice(2);
  if (/^1[3-9]\d{9}$/.test(phone)) return AUTH.phoneDefaultRegion + phone;
  return phone;
}

/* ---------- 会话 ---------- */
export async function currentSession() {
  const { data } = await db.auth.getSession();
  return data?.session || null;
}

export function onAuthStateChange(handler) {
  const { data } = db.auth.onAuthStateChange((event, session) => handler(event, session));
  return () => data?.subscription?.unsubscribe?.();
}

export async function signOut() {
  try {
    await db.auth.signOut();
  } catch {
    /* 没登录 / 网络异常都不该阻断前端退出 */
  }
}

/* ---------- 邮箱验证码 ---------- */
export async function sendEmailOtp(email) {
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true }
  });
  if (error) throw fail(error, '发送邮箱验证码');
}

export async function verifyEmailOtp(email, token) {
  const { data, error } = await db.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw fail(error, '校验邮箱验证码');
  return data?.session || null;
}

/* ---------- 手机号验证码 ---------- */
export async function sendPhoneOtp(phone) {
  const { error } = await db.auth.signInWithOtp({
    phone: normalizePhone(phone),
    options: { shouldCreateUser: true }
  });
  if (error) throw fail(error, '发送短信验证码');
}

export async function verifyPhoneOtp(phone, token) {
  const { data, error } = await db.auth.verifyOtp({
    phone: normalizePhone(phone),
    token,
    type: 'sms'
  });
  if (error) throw fail(error, '校验短信验证码');
  return data?.session || null;
}

/* ---------- 账号密码（内部邮箱 + bcrypt，Supabase Auth 侧完成） ---------- */
export async function signInPassword(email, password) {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw fail(error, '密码登录');
  return data?.session || null;
}

export async function signUpPassword(email, password, nickname) {
  const redirectTo = window.location.origin + window.location.pathname;
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      data: { user_name: String(nickname || '').slice(0, 20) },
      emailRedirectTo: redirectTo
    }
  });
  if (error) throw fail(error, '注册');
  /* 项目开了邮箱确认时 session 为 null —— 由上层给出明确提示 */
  return { session: data?.session || null, user: data?.user || null };
}

export async function updatePassword(newPassword) {
  const { error } = await db.auth.updateUser({ password: newPassword });
  if (error) throw fail(error, '修改密码');
}

/** 更新用户元数据（昵称等，不改动密码） */
export async function updateUserMetadata(data) {
  const { error } = await db.auth.updateUser({ data });
  if (error) throw fail(error, '更新资料');
}

/* ---------- GitHub OAuth ---------- */
export async function signInWithGithub() {
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await db.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo, scopes: 'read:user user:email' }
  });
  if (error) throw fail(error, 'GitHub 登录');
}