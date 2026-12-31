/* ============================================================
   services/logService.js · 运行日志
   ------------------------------------------------------------
   三种来源合并到同一个缓冲区：
   1. 本机操作（写库 + 本地立即显示）
   2. 拉取最近 N 条（首次进入仪表盘）
   3. Realtime 订阅（其他访客的操作）
   为避免"自己写的日志被自己订阅回声"，做了短时间去重。
   ============================================================ */

import * as logRepo from '../data/logRepo.js';
import { state, setLogs } from '../core/store.js';
import { LIMITS } from '../config.js';

let dedupe = new Map(); // key -> 过期时间戳
let unsubscribe = null;

function nowClock() {
  return new Date().toLocaleTimeString();
}

function keyOf(username, msg) {
  return `${username || ''}|${msg}`;
}

function markPending(username, msg) {
  dedupe.set(keyOf(username, msg), Date.now() + 8000);
  if (dedupe.size > 200) {
    const cutoff = Date.now();
    for (const [k, v] of dedupe) if (v < cutoff) dedupe.delete(k);
  }
}

function consumePending(username, msg) {
  const k = keyOf(username, msg);
  const until = dedupe.get(k);
  if (until && until > Date.now()) {
    dedupe.delete(k);
    return true;
  }
  return false;
}

function pushLocal(entry) {
  const next = [...state.logs, entry];
  if (next.length > LIMITS.logBuffer) next.splice(0, next.length - LIMITS.logBuffer);
  setLogs(next);
}

/* ---------- 对外：写日志 ---------- */
export async function add(msg, type = 'info') {
  const username = state.session?.username || '游客';
  pushLocal({ t: nowClock(), msg: `[${username}] ${msg}`, type });
  /* 游客只在本机显示，不落库：日志表已关闭匿名写入 */
  if (!state.session) return;
  markPending(username, msg);
  try {
    await logRepo.append({ msg, type, username });
  } catch (err) {
    console.warn('[logService] 日志落库失败:', err.message);
  }
}

/** 以指定身份发言（桌宠用）：游客只在本机显示，登录用户才落库 */
export async function addAs(username, msg, type = 'info') {
  const name = String(username || '小鱼').slice(0, 20);
  pushLocal({ t: nowClock(), msg: `[${name}] ${msg}`, type });
  if (!state.session) return;
  markPending(name, msg);
  try {
    await logRepo.append({ msg, type, username: name });
  } catch (err) {
    console.warn('[logService] 桌宠日志落库失败:', err.message);
  }
}

/* ---------- 对外：拉取历史 ---------- */
export async function pull() {
  try {
    const rows = await logRepo.recent(60);
    if (!rows.length) return;
    /* 双保险：后端触发器淘汰旧日志之外，前端拉取时再按 30 分钟窗口过滤一次，
       避免后端尚未清理的旧记录回到界面上 */
    const cutoff = Date.now() - LIMITS.logRetentionMs;
    const fresh = rows.filter((r) => !r.created_at || new Date(r.created_at).getTime() >= cutoff);
    if (!fresh.length) {
      setLogs([]);
      dedupe.clear();
      return;
    }
    dedupe.clear();
    setLogs(
      fresh.map((r) => ({
        t: r.created_at ? new Date(r.created_at).toLocaleTimeString() : nowClock(),
        msg: (r.username ? `[${r.username}] ` : '') + r.msg,
        type: r.type || 'info'
      }))
    );
  } catch (err) {
    console.warn('[logService] 日志拉取失败:', err.message);
  }
}

/* ---------- 对外：订阅 ---------- */
export function subscribeRealtime() {
  if (unsubscribe) return unsubscribe;
  unsubscribe = logRepo.subscribe((row) => {
    if (!row) return;
    if (consumePending(row.username, row.msg)) return; // 自己刚写入的那条，忽略回声
    pushLocal({
      t: row.created_at ? new Date(row.created_at).toLocaleTimeString() : nowClock(),
      msg: `[${row.username || '游客'}] ${row.msg}`,
      type: row.type || 'info'
    });
  });
  return unsubscribe;
}

/* ---------- 定时清理 ---------- */
export async function purgeIfAllowed() {
  /* 游客没有日志权限，不触发清理；普通用户也无权清空全部（RLS 会拒） */
  if (!state.session) return;
  try {
    await logRepo.purge();
  } catch (err) {
    console.warn('[logService] 日志库清理失败（可能只有管理员能清空）:', err.message);
  }
  /* 无论库里删没删成功，本地缓冲和去重表先清空，避免旧文字一直挂在界面上 */
  setLogs([]);
  dedupe.clear();
  await add('已自动清除实时日志内容和缓存', 'sys');
}

/* ---------- 管理员手动清空全部日志（删库 + 清本地） ---------- */
export async function clearAll() {
  if (!state.session) return;
  /* 先删数据库全表；RLS 仅 admin/super 放行，失败会抛错给界面提示 */
  await logRepo.purge();
  setLogs([]);
  dedupe.clear();
  /* 写一条审计日志，署名用身份而非账号名，让其他端知道被清空过 */
  await addAs('管理员', '已手动清空全部实时日志', 'sys');
}
