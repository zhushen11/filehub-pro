/* ============================================================
   data/messageRepo.js · 聊天消息
   ------------------------------------------------------------
   消息表 messages：sender=昵称，sender_id=本人 uid，content=正文。
   库里最多保留最新 10 条，由后端触发器淘汰最旧消息；
   本层只负责存取与实时订阅，不做权限判断。
   ============================================================ */

import { db, T, countRequest } from './client.js';

const TABLE = T.messages;

/** 拉取最近 limit 条，按时间正序返回（旧 → 新） */
export async function recent(limit = 10) {
  countRequest();
  const { data, error } = await db
    .from(TABLE)
    .select('id, sender, sender_id, content, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.warn('[messageRepo] 消息读取失败:', error.message);
    return [];
  }
  return (data || []).reverse();
}

/** 写入一条消息 */
export async function insert({ sender, senderId, content }) {
  countRequest();
  const { error } = await db
    .from(TABLE)
    .insert({ sender, sender_id: senderId, content });
  if (error) throw new Error('消息发送失败：' + error.message);
}

/** 删除一条消息（本人或管理员，RLS 兜底） */
export async function remove(id) {
  countRequest();
  const { error } = await db.from(TABLE).delete().eq('id', id);
  if (error) throw new Error('删除消息失败：' + error.message);
}

/** 订阅新消息；返回取消订阅函数 */
export function subscribe(onInsert) {
  const channel = db
    .channel('messages-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: TABLE },
      (payload) => onInsert(payload.new)
    )
    .subscribe();
  return () => db.removeChannel(channel);
}
