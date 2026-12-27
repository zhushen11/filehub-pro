/* ============================================================
   services/monitorService.js · 运行指标
   ------------------------------------------------------------
   只做"测量"，不画图：
   - 接口延迟（ping）
   - 在线会话（presence）
   - 采样序列（交给 UI 画折线）
   ============================================================ */

import { db, T } from '../data/client.js';
import * as presenceRepo from '../data/presenceRepo.js';
import { state, patchMetrics } from '../core/store.js';
import { withTimeout } from '../utils.js';
import { LIMITS, TIMING, STORAGE_KEYS } from '../config.js';

const SERIES_LENGTH = 20;
const latencySeries = [];
const availabilitySeries = [];
let visitorId = '';

/* ---------- 延迟探测 ----------
 * 用 settings 表做探活：游客也有读权限，且不会暴露任何账号数据。
 * （旧版查 users 表，该表已被 RLS 彻底关闭。）
 */
async function pingDb() {
  const { error } = await db.from(T.settings).select('key', { count: 'exact', head: true });
  if (error) throw error;
  return true;
}

export async function ping() {
  const started = performance.now();
  let ready = false;
  let status = '无法连接';

  try {
    await withTimeout(pingDb(), TIMING.requestTimeout, '连接超时');
    ready = true;
    status = '已连接';
  } catch (err) {
    ready = false;
    status = err.message === '连接超时' ? '连接超时（离线模式）' : '数据库错误';
  }

  const latency = Math.round(performance.now() - started);
  pushSample(latency, ready);
  patchMetrics({ latency, ready, status });
  return { latency, ready, status };
}

function pushSample(latency, ready) {
  latencySeries.push(latency);
  availabilitySeries.push(ready ? 100 : 0);
  if (latencySeries.length > SERIES_LENGTH) latencySeries.shift();
  if (availabilitySeries.length > SERIES_LENGTH) availabilitySeries.shift();
}

export const latencyData = () => latencySeries.slice();
export const availabilityData = () => availabilitySeries.slice();

/* ---------- 在线会话 ---------- */
function ensureVisitorId() {
  if (visitorId) return visitorId;
  try {
    visitorId = sessionStorage.getItem(STORAGE_KEYS.visitor) || '';
    if (!visitorId) {
      visitorId = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(STORAGE_KEYS.visitor, visitorId);
    }
  } catch {
    visitorId = 'v' + Date.now().toString(36);
  }
  return visitorId;
}

/** 当前标签页的访客标识（在线名单里用来标出“我”） */
export const currentVisitorId = () => ensureVisitorId();

export async function touchPresence() {
  /* 游客不写在线表：presence 只允许登录用户读写，游客上报只会得到 401 */
  if (!state.session) return;
  await presenceRepo.touch(ensureVisitorId(), state.session.username);
}

export async function refreshOnline() {
  /* 游客不读在线名单：连查询都会被 RLS 拒绝，直接返回 0 避免控制台噪音 */
  if (!state.session) {
    patchMetrics({ online: 0 });
    return 0;
  }
  const cutoff = new Date(Date.now() - LIMITS.presenceTtlMs).toISOString();
  await presenceRepo.pruneBefore(cutoff);
  const online = await presenceRepo.count();
  patchMetrics({ online });
  return online;
}

/* ---------- 会话指标 ---------- */
export function markSynced() {
  patchMetrics({ lastSyncAt: Date.now() });
}