/* ============================================================
   data/profileRepo.js · 登录用户档案（角色/昵称）
   ------------------------------------------------------------
   Supabase Auth 只负责"证明你是谁"，角色仍然放在自己的表里。
   profiles 表由 supabase/auth-login.sql 创建；如果还没建，
   这里一律返回 null，上层退化成默认普通用户，不影响登录。
   ============================================================ */

import { db, T, unwrap } from './client.js';

/** 按 auth.users.id 读档案；表不存在时静默返回 null */
export async function findByAuthId(id) {
  if (!id) return null;
  try {
    const data = await unwrap(
      await db.from(T.profiles).select('id,email,phone,display_name,role').eq('id', id).maybeSingle(),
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