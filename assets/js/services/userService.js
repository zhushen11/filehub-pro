/* ============================================================
   services/userService.js · 用户管理（管理员视角，V5）
   ------------------------------------------------------------
   数据源从 users 表换成 profiles（auth 用户 -> 角色）。
   所有写操作先过 permission 策略（界面级），再由数据库 RLS / RPC 兜底。
   ============================================================ */

import * as profileRepo from '../data/profileRepo.js';
import { state, setUsers, emit } from '../core/store.js';
import { is } from '../utils.js';
import { canCreateAdmin, canResetPassword, canDeleteUser, canChangeRole, visibleUsers } from './permission.js';
import { ROLE } from '../config.js';

/** 拉取账号列表：未登录直接清空，失败不阻断首屏 */
export async function refreshUsers() {
  if (!state.session) {
    setUsers([]);
    return [];
  }
  try {
    const users = await profileRepo.list();
    setUsers(users);
    return users;
  } catch (err) {
    console.warn('[users] 读取账号列表失败:', err.message);
    setUsers([]);
    return [];
  }
}

/** 当前会话可见的用户列表 */
export function listVisibleUsers() {
  return visibleUsers(state.users, state.session);
}

function findTarget(username) {
  const target = state.users.find((u) => u.username === username);
  if (!target) throw new Error('账号不存在');
  return target;
}

export async function createAdmin(username, password) {
  if (!canCreateAdmin(state.session)) throw new Error('仅超级管理员可新增管理员');
  const name = String(username || '').trim();
  if (!is.username(name)) throw new Error('账号需 3-20 位，可用中文 / 拼音字母 / 数字 / 下划线');
  if (!is.password(password)) throw new Error('密码 6-20 位，只能用数字和字母');
  if (state.users.some((u) => u.username.toLowerCase() === name.toLowerCase())) throw new Error('该账号已存在');

  await profileRepo.createAdmin(name, password);
  await refreshUsers();
  emit('users:created', { username: name });
}

export async function resetPassword(username, newPassword) {
  const target = findTarget(username);
  if (!canResetPassword(target, state.session)) throw new Error('无权限重置该账号密码');
  if (!is.password(newPassword)) throw new Error('密码 6-20 位，只能用数字和字母');

  await profileRepo.resetPassword(target.uid, newPassword);
  emit('users:password-reset', { username });
}

/** 超管：把普通用户提为管理员，或把管理员降为普通用户 */
export async function setRole(username, role) {
  const target = findTarget(username);
  if (role !== ROLE.ADMIN && role !== ROLE.USER) throw new Error('角色只能是管理员或普通用户');
  if (!canChangeRole(target, state.session)) throw new Error('仅超级管理员可调整角色');
  if (target.role === role) return;

  await profileRepo.updateRole(target.uid, role);
  await refreshUsers();
  emit('users:role-changed', { username, role });
}

export async function removeUser(username) {
  const target = findTarget(username);
  if (!canDeleteUser(target, state.session)) throw new Error('无权限删除该账号');

  await profileRepo.removeUser(target.uid);
  await refreshUsers();
  emit('users:deleted', { username });
}
