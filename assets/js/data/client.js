/* ============================================================
   data/client.js · 数据访问层之「连接」
   ------------------------------------------------------------
   全应用只在这里创建一次 Supabase 客户端。
   注意：Supabase SDK 通过 CDN 以 UMD 方式加载（window.supabase），
   因此这里读取全局对象而不是 import，避免引入打包器。
   ============================================================ */

import { SUPABASE } from '../config.js';
import { state } from '../core/store.js';

function createClient() {
  const lib = window.supabase;
  if (!lib || typeof lib.createClient !== 'function') {
    throw new Error('Supabase SDK 未加载：请检查网络或 CDN 是否可访问');
  }
  return lib.createClient(SUPABASE.url, SUPABASE.key, {
    /* GitHub OAuth 回跳、验证码登录都要靠 SDK 保存会话，故开启持久化 */
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}

export const db = createClient();

/** 统计"本次会话发起过的请求数"（仅本地展示，无副作用） */
export function countRequest(n = 1) {
  state.metrics.requests += n;
}

/** 统一把 { data, error } 转成"成功返回 data / 失败抛错" */
export function unwrap(result, label = '接口调用失败') {
  const { data, error } = result || {};
  if (error) {
    const err = new Error(`${label}：${error.message || error}`);
    err.cause = error;
    throw err;
  }
  return data;
}

/** 表名快捷引用 */
export const T = SUPABASE.tables;
export const BUCKET = SUPABASE.buckets;