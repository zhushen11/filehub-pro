/* ============================================================
   data/logRepo.js · 运行日志
   ------------------------------------------------------------
   日志表同时被「写入」和「实时订阅」使用；
   写入失败不应影响主流程，因此这一层把异常吞掉并只在控制台告警。
   ============================================================ */

import { db, T, countRequest } from './client.js';

const TABLE = T.logs;

export async function append({ msg, type = 'info', username = '游客' }) {
  countRequest();
  const { error } = await db.from(TABLE).insert({ msg, type, username });
  if (error) console.warn('[logRepo] 日志写入失败:', error.message);
}

export async function recent(limit = 60) {
  countRequest();
  const { data, error } = await db
    .from(TABLE)
    .select('msg,type,username,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.warn('[logRepo] 日志读取失败:', error.message);
    return [];
  }
  return (data || []).reverse();
}

/** 清空全部日志（谨慎：会影响所有访客的"实时运行日志"）
    PostgREST 要求 DELETE 必须带 WHERE，这里用永真条件匹配全表 */
export async function purge() {
  countRequest();
  const { error } = await db
    .from(TABLE)
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) throw new Error('日志清理失败：' + error.message);
}

/** 订阅新增日志；返回取消订阅函数 */
export function subscribe(onInsert) {
  const channel = db
    .channel('logs-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: TABLE },
      (payload) => onInsert(payload.new)
    )
    .subscribe();
  return () => db.removeChannel(channel);
}