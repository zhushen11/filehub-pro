/* ============================================================
   data/profileRepo.js · 登录用户档案（角色/昵称）
   ------------------------------------------------------------
   Supabase Auth 只负责"证明你是谁"，角色放在 profiles 表。
   profiles 由 supabase/upgrade-auth-rls.sql 创建；没建时一律返回 null，
   上层退化成默认普通用户，不影响登录。
   管理类写操作（建号/改角色/删号/改密码）走 security definer 函数，
   前端永远拿不到 service_role key。
   ============================================================ */

import { db, T, unwrap } from './client.js';
import { toAccountEmail } from '../utils.js';

const NEED_SQL = '该功能需要先在 Supabase 执行升级脚本 upgrade-auth-rls.sql';

/** 按 auth.users.id 读档案；表不存在时静默返回 null */
export async function findByAuthId(id) {
  if (!id) return null;
  try {
    const data = await unwrap(
      await db.from(T.profiles).select('id,email,phone,display_name,role,created_at').eq('id', id).maybeSingle(),
      '读取用户档案失败'
    );
    return data || null;
  } catch (err) {
    /* 42P01 = 表不存在；没建表不该阻断登录 */
    const code = err?.cause?.code || '';
    if (code === '42P01' || /does not exist|schema cache/i.test(err.message)) return null;
    console.warn('[profileRepo] 读取档案失败:', err.message);
    return null;
  }
}

/** 档案里的角色是否有效 */
export function roleOf(profile, fallback) {
  const role = profile?.role;
  if (role === 'super' || role === 'admin' || role === 'user') return role;
  return fallback;
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 把 profiles 行映射成界面用的账号对象 */
export function mapRow(p) {
  const nick = (p?.display_name || '').trim();
  const fromEmail = String(p?.email || '').split('@')[0];
  return {
    uid: p.id,
    username: nick || fromEmail || '未命名',
    email: p.email || '',
    role: p.role || 'user',
    createdAt: fmtDate(p.created_at)
  };
}

/** 管理员可见的账号列表（RLS 决定真的能看到谁：超管全量，管理员只看普通用户） */
export async function list() {
  try {
    const data = await unwrap(
      await db.from(T.profiles).select('id,email,display_name,role,created_at').order('created_at', { ascending: true }),
      '读取账号列表失败'
    );
    return (data || []).map(mapRow);
  } catch (err) {
    const code = err?.cause?.code || '';
    if (code === '42P01' || /does not exist|schema cache/i.test(err.message)) return [];
    throw err;
  }
}

async function rpc(fn, args, label) {
  const { error } = await db.rpc(fn, args);
  if (!error) return true;
  const msg = String(error.message || '');
  if (/could not find the function|does not exist|schema cache/i.test(msg)) throw new Error(NEED_SQL);
  if (/只有超级管理员|无权限|not allowed|only/i.test(msg)) throw new Error('无权限执行该操作');
  throw new Error(`${label}失败：${msg}`);
}

/** 超管：调整角色（user / admin） */
export async function updateRole(uid, role) {
  if (!uid) throw new Error('账号不存在');
  const { error } = await db.from(T.profiles).update({ role }).eq('id', uid);
  if (error) {
    const msg = String(error.message || '');
    if (/row-level security|permission denied/i.test(msg)) throw new Error('数据库拒绝了这次修改：请确认当前账号是超级管理员');
    throw new Error('调整角色失败：' + msg);
  }
  return true;
}

/** 本人：更新自己的昵称（角色保持不变，RLS 校验 my_role）；失败抛错供上层判定 */
export async function updateOwnDisplayName(uid, displayName) {
  if (!uid) throw new Error('账号不存在');
  const { error } = await db.from(T.profiles).update({ display_name: displayName }).eq('id', uid);
  if (error) throw new Error('昵称写入失败：' + String(error.message || ''));
}

/** 注册补写失败：删除刚创建的半成品新号（后端限 10 分钟内本人；函数未部署时兜底放行） */
export async function deleteSelfFresh() {
  try {
    const { error } = await db.rpc('fh_delete_self_fresh', {});
    if (error) {
      const msg = String(error.message || '');
      if (/could not find the function|does not exist|schema cache|function .* not found/i.test(msg)) return false;
      console.warn('[profileRepo] 清理半成品号失败:', msg);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[profileRepo] 清理半成品号异常:', err.message);
    return false;
  }
}

/** 超管：新建管理员账号（security definer 函数代建 auth 用户） */
export async function createAdmin(name, password) {
  /* 前端先把用户名算成内部邮箱再传过去：中文名在 SQL 里没有相同的哈希算法 */
  const email = toAccountEmail(name);
  return rpc('fh_admin_create_user', { p_name: name, p_password: password, p_email: email }, '新增管理员');
}

/** 超管：重置某人密码 */
export async function resetPassword(uid, password) {
  return rpc('fh_admin_set_password', { p_uid: uid, p_password: password }, '重置密码');
}

/** 超管/管理员：删除账号 */
export async function removeUser(uid) {
  return rpc('fh_admin_delete_user', { p_uid: uid }, '删除账号');
}

/* ---------- 注册前查重（security definer RPC，anon 可调，仅返回布尔） ---------- */
async function callExists(fn, args, label) {
  try {
    const { data, error } = await db.rpc(fn, args);
    if (error) {
      const msg = String(error.message || '');
      /* 函数还没部署（老项目）：不阻断，返回 false 交由后续校验兜底 */
      if (/could not find the function|does not exist|schema cache|function .* not found/i.test(msg)) return false;
      throw new Error(`${label}失败：${msg}`);
    }
    return data === true;
  } catch (err) {
    const code = err?.cause?.code || '';
    if (code === '42P01' || /does not exist|schema cache/i.test(err.message)) return false;
    throw err;
  }
}

/** 邮箱是否已注册 */
export async function emailExists(email) {
  return callExists('fh_email_exists', { p_email: String(email || '').trim().toLowerCase() }, '校验邮箱');
}

/** 昵称是否已被占用 */
export async function nameExists(name) {
  return callExists('fh_name_exists', { p_name: String(name || '').trim() }, '校验昵称');
}

/** 注册可用性：返回 { email, name } 哪个已被占用 */
export async function registrationTaken(email, name) {
  const [emailTaken, nameTaken] = await Promise.all([emailExists(email), nameExists(name)]);
  return { email: emailTaken, name: nameTaken };
}
