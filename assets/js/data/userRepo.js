/* ============================================================
   data/userRepo.js · 用户表访问
   ------------------------------------------------------------
   安全约定：任何查询都不 select pass_hash，
   只把散列值作为筛选条件参与比较（服务端 where），不落回前端内存。
   ============================================================ */

import { db, T, unwrap, countRequest } from './client.js';
import { formatTimestamp } from '../utils.js';

const TABLE = T.users;

/**
 * 登录校验：命中返回 { username, role }，否则 null。
 * 使用 select('username,role') 而非 select('*')，避免把整表密码散列泄露到浏览器。
 */
export async function findByCredentials(username, passHash) {
  countRequest();
  const data = unwrap(
    await db
      .from(TABLE)
      .select('username,role')
      .eq('username', username)
      .eq('pass_hash', passHash)
      .maybeSingle(),
    '登录查询失败'
  );
  return data ? { username: data.username, role: data.role } : null;
}

/** 校验某个账号当前密码是否匹配（改密时用），不返回散列本身 */
export async function verifyPassword(username, passHash) {
  countRequest();
  const data = unwrap(
    await db
      .from(TABLE)
      .select('username')
      .eq('username', username)
      .eq('pass_hash', passHash)
      .maybeSingle(),
    '密码校验失败'
  );
  return !!data;
}

export async function exists(username) {
  countRequest();
  const data = unwrap(
    await db.from(TABLE).select('username').eq('username', username).maybeSingle(),
    '账号查询失败'
  );
  return !!data;
}

export async function list() {
  countRequest();
  const rows = unwrap(
    await db.from(TABLE).select('username,role,created_at'),
    '用户列表加载失败'
  ) || [];
  return rows.map((r) => ({
    username: r.username,
    role: r.role || 'user',
    createdAt: formatTimestamp(r.created_at)
  }));
}

export async function create({ username, passHash, role = 'user' }) {
  countRequest();
  unwrap(
    await db.from(TABLE).insert({ username, pass_hash: passHash, role }),
    '创建账号失败'
  );
}

export async function updatePassword(username, passHash) {
  countRequest();
  unwrap(
    await db.from(TABLE).update({ pass_hash: passHash }).eq('username', username),
    '更新密码失败'
  );
}

export async function updateRole(username, role) {
  countRequest();
  unwrap(
    await db.from(TABLE).update({ role }).eq('username', username),
    '更新角色失败'
  );
}

export async function remove(username) {
  countRequest();
  unwrap(await db.from(TABLE).delete().eq('username', username), '删除账号失败');
}

/** 登录探活 / 延迟探测：只取 1 行，不拉全表 */
export async function ping() {
  countRequest();
  const { error } = await db.from(TABLE).select('username', { count: 'exact', head: true });
  if (error) throw error;
  return true;
}