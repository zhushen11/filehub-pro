/* ============================================================
   data/presenceRepo.js · 在线会话（presence 表）
   ------------------------------------------------------------
   表结构：vid(text, pk) + username(text) + last_active(timestamptz)
   客户端每 30s upsert 一次；读在线数前先清理过期记录。
   ============================================================ */

import { db, T, unwrap, countRequest } from './client.js';

const TABLE = T.presence;

export async function touch(vid, username) {
  countRequest();
  const { error } = await db
    .from(TABLE)
    .upsert({ vid, username, last_active: new Date().toISOString() });
  if (error) console.warn('[presenceRepo] 心跳写入失败:', error.message);
}

export async function pruneBefore(isoTime) {
  countRequest();
  const { error } = await db.from(TABLE).delete().lt('last_active', isoTime);
  if (error) console.warn('[presenceRepo] 过期会话清理失败:', error.message);
}

/** 读取在线窗口内的会话明细（桌宠的“在线用户”列表用） */
export async function list(cutoffIso) {
  countRequest();
  const { data, error } = await db
    .from(TABLE)
    .select('vid,username,last_active')
    .gt('last_active', cutoffIso)
    .order('last_active', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

export async function count() {
  countRequest();
  const { count: total, error } = await db
    .from(TABLE)
    .select('vid', { count: 'exact', head: true });
  if (error) throw error;
  return total || 0;
}