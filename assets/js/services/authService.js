/* ============================================================
   services/authService.js · 认证与会话
   ------------------------------------------------------------
   职责：校验输入 → 调 repo → 维护会话 → 广播事件。
   会话存 sessionStorage（关闭标签页即失效），不持久化到 localStorage。
   ============================================================ */

import * as userRepo from '../data/userRepo.js';
import { setSession, state, emit } from '../core/store.js';
import { hashPassword, is } from '../utils.js';
import { STORAGE_KEYS, ROLE } from '../config.js';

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

/* ---------- 退出 ---------- */
export function logout() {
  persist(null);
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
  if (!session) return;
  const found = users.find((u) => u.username === session.username);
  if (!found) {
    logout();
    return;
  }
  if (found.role !== session.role) persist({ username: found.username, role: found.role });
}