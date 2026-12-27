/* ============================================================
   services/permission.js · 权限策略（纯函数，可单测）
   ------------------------------------------------------------
   ⚠️ 说明：这是"界面级"权限，只决定按钮/入口是否可见可用。
   真正的安全边界必须落在数据库 RLS 上（见 supabase/schema.sql），
   否则任何人绕过前端直接调 REST 接口依旧能改数据。
   ============================================================ */

import { ROLE } from '../config.js';

export function roleLabel(role) {
  if (role === ROLE.SUPER) return '超级管理员';
  if (role === ROLE.ADMIN) return '普通管理员';
  return '普通用户';
}

export function roleShort(role) {
  if (role === ROLE.SUPER) return '· 超级管理员';
  if (role === ROLE.ADMIN) return '· 管理员';
  return '· 用户';
}

export function isLoggedIn(session) {
  return !!session;
}

export function isSuper(session) {
  return session?.role === ROLE.SUPER;
}

export function isAdmin(session) {
  return session?.role === ROLE.ADMIN || isSuper(session);
}

/* ---------- 文件 ---------- */
/**
 * 删除权限矩阵：
 * - 超级管理员：任意文件
 * - 普通管理员：自己上传的 + 普通用户上传的
 * - 普通用户：仅自己上传的
 */
export function canDeleteFile(file, session, users = []) {
  if (!session || !file) return false;
  if (isSuper(session)) return true;
  if (file.uploader === session.username) return true;
  if (session.role !== ROLE.ADMIN) return false;
  const owner = users.find((u) => u.username === file.uploader);
  const ownerRole = owner ? owner.role : ROLE.USER;
  return ownerRole === ROLE.USER;
}

/* ---------- 公开展示（游客可见） ----------
 * 只有管理员以上能把文件设为"对外展示"；游客视角只看到这份清单。
 */
export function canFeatureFile(session) {
  return isAdmin(session);
}

/* ---------- 用户 ---------- */
export function canAccessUserAdmin(session) {
  return isAdmin(session);
}

/** 能否看到"新增管理员"：仅超级管理员 */
export function canCreateAdmin(session) {
  return isSuper(session);
}

export function canResetPassword(targetUser, session) {
  if (!session || !targetUser) return false;
  if (isSuper(session)) return targetUser.role !== ROLE.SUPER;
  if (session.role === ROLE.ADMIN) return targetUser.role === ROLE.USER;
  return false;
}

export function canDeleteUser(targetUser, session) {
  if (!session || !targetUser) return false;
  if (targetUser.username === session.username) return false;
  if (targetUser.role === ROLE.SUPER) return false;
  if (isSuper(session)) return true;
  if (session.role === ROLE.ADMIN) return targetUser.role === ROLE.USER;
  return false;
}

/** 能否改别人的角色：只有超管，且不能动自己 / 其他超管 */
export function canChangeRole(targetUser, session) {
  if (!session || !targetUser) return false;
  if (!isSuper(session)) return false;
  if (targetUser.username === session.username) return false;
  return targetUser.role !== ROLE.SUPER;
}

/** 用户列表的可见范围：超管全量，管理员只看普通用户 */
export function visibleUsers(users, session) {
  if (isSuper(session)) return users;
  if (session?.role === ROLE.ADMIN) return users.filter((u) => u.role === ROLE.USER);
  return [];
}

/* ---------- 页面 ---------- */
export function canAccessView(view, session) {
  switch (view) {
    case 'files':
      return true;
    case 'dashboard':
      /* 运行状态含在线用户、日志等，游客不开放 */
      return isLoggedIn(session);
    case 'admin':
    case 'settings':
      return isLoggedIn(session);
    case 'users':
      return isAdmin(session);
    case 'navs':
      return isSuper(session);
    default:
      return false;
  }
}