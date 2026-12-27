/* ============================================================
   services/userService.js · 用户管理（管理员视角）
   ------------------------------------------------------------
   所有写操作先过 permission 策略，再落库，最后刷新 store。
   ============================================================ */

import * as userRepo from '../data/userRepo.js';
import { state, setUsers, emit } from '../core/store.js';
import { hashPassword, is } from '../utils.js';
import { canCreateAdmin, canResetPassword, canDeleteUser, canChangeRole, visibleUsers } from './permission.js';
import { ROLE } from '../config.js';

export async function refreshUsers() {
  const users = await userRepo.list();
  setUsers(users);
  return users;
}

/** 当前会话可见的用户列表 */
export function listVisibleUsers() {
  return visibleUsers(state.users, state.session);
}

export async function createAdmin(username, password) {
  if (!canCreateAdmin(state.session)) throw new Error('仅超级管理员可新增管理员');
  const name = String(username || '').trim();
  if (!is.username(name)) throw new Error('账号需 3-20 位字母 / 数字 / 下划线');
  if (!is.password(password)) throw new Error('密码至少 6 位');
  if (await userRepo.exists(name)) throw new Error('该账号已存在');

  await userRepo.create({ username: name, passHash: hashPassword(password), role: ROLE.ADMIN });
  await refreshUsers();
  emit('users:created', { username: name });
}

export async function resetPassword(username, newPassword) {
  const target = state.users.find((u) => u.username === username);
  if (!target) throw new Error('账号不存在');
  if (!canResetPassword(target, state.session)) throw new Error('无权限重置该账号密码');
  if (!is.password(newPassword)) throw new Error('密码至少 6 位');

  await userRepo.updatePassword(username, hashPassword(newPassword));
  emit('users:password-reset', { username });
}

/** 超管：把普通用户提为管理员，或把管理员降为普通用户 */
export async function setRole(username, role) {
  const target = state.users.find((u) => u.username === username);
  if (!target) throw new Error('账号不存在');
  if (role !== ROLE.ADMIN && role !== ROLE.USER) throw new Error('角色只能是管理员或普通用户');
  if (!canChangeRole(target, state.session)) throw new Error('仅超级管理员可调整角色');
  if (target.role === role) return;

  await userRepo.updateRole(username, role);
  await refreshUsers();
  emit('users:role-changed', { username, role });
}

export async function removeUser(username) {
  const target = state.users.find((u) => u.username === username);
  if (!target) throw new Error('账号不存在');
  if (!canDeleteUser(target, state.session)) throw new Error('无权限删除该账号');

  await userRepo.remove(username);
  await refreshUsers();
  emit('users:deleted', { username });
}