/* ============================================================
   pet/petAssistant.js · 桌宠的“助理逻辑”
   ------------------------------------------------------------
   把分散的状态（连接指标 / 文件 / 在线会话 / 运行日志）
   汇总成一份快照，并翻译成桌宠能说的话。
   只读数据，不改数据；写操作一律交回 services 层。
   ============================================================ */

import { state } from '../core/store.js';
import { LIMITS, SUPABASE } from '../config.js';
import * as presenceRepo from '../data/presenceRepo.js';
import { formatSize, formatDuration, formatTimestamp } from '../utils.js';
import { currentVisitorId } from '../services/monitorService.js';

/** 在线窗口起点（ISO），presence 表里早于它的记录视为已离线 */
export function onlineCutoff() {
  return new Date(Date.now() - LIMITS.presenceTtlMs).toISOString();
}

/** 把 presence 行按用户名归并，同一人多标签页只算一个人 */
export function groupOnline(rows, selfVid = currentVisitorId()) {
  const map = new Map();
  for (const row of rows || []) {
    const name = row.username || '游客';
    const seen = map.get(name);
    const at = Date.parse(row.last_active) || 0;
    if (!seen) {
      map.set(name, { username: name, sessions: 1, lastActive: at, self: row.vid === selfVid });
      continue;
    }
    seen.sessions += 1;
    if (at > seen.lastActive) seen.lastActive = at;
    if (row.vid === selfVid) seen.self = true;
  }
  return Array.from(map.values()).sort((a, b) => b.lastActive - a.lastActive);
}

/** 汇总一份“运行状态”快照；网络失败时降级为本地缓存，不让桌宠报错 */
export async function collect() {
  let rows = [];
  let degraded = false;
  try {
    /* 游客没有读在线名单的权限，跳过查询直接按"无人在线"处理 */
    if (state.session) rows = await presenceRepo.list(onlineCutoff());
  } catch (err) {
    degraded = true;
    console.warn('[petAssistant] 在线名单获取失败:', err.message);
  }

  const online = groupOnline(rows);
  const files = state.files || [];
  const totalSize = files.reduce((sum, f) => sum + (Number(f.size) || 0), 0);
  const latest = files.reduce((acc, f) => {
    const at = Date.parse(f.created_at) || 0;
    return at > (acc.at || 0) ? { name: f.name, at } : acc;
  }, {});

  return {
    degraded,
    status: state.metrics.status || '正在连接…',
    ready: !!state.metrics.ready,
    latency: state.metrics.latency || 0,
    requests: state.metrics.requests || 0,
    uptimeMs: Date.now() - (state.metrics.startedAt || Date.now()),
    lastSyncAt: state.metrics.lastSyncAt || 0,
    online,
    onlineCount: online.length,
    guestCount: online.filter((u) => u.username === '游客').length,
    fileCount: files.length,
    totalSize,
    latestFile: latest.name || '',
    latestFileAt: latest.at || 0,
    logs: state.logs || [],
    quota: LIMITS.storageQuota
  };
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** 主动搭话：按当前状态挑一句最有信息量的 */
export function smallTalk(snap) {
  if (!snap.ready) return pick(['连不上数据库…我先蹲着', '网络好像卡住了，检查一下？', '连接断了，我在等它回来']);
  return pick([
    `现在 ${snap.onlineCount} 人在线，${snap.fileCount} 个文件共 ${formatSize(snap.totalSize)}`,
    `延迟 ${snap.latency}ms，${snap.status}`,
    snap.latestFile ? `最新上传：${snap.latestFile}` : '还没有文件，上传一个试试？',
    `已运行 ${formatDuration(snap.uptimeMs)}，发了 ${snap.requests} 次请求`,
    `在线的人：${snap.online.slice(0, 3).map((u) => u.username).join('、') || '就我一个'}`
  ]);
}

/** 被戳一下时的回应 */
export function pokeTalk(snap) {
  return pick([
    '诶？我在呢',
    `要我看看状态吗？延迟 ${snap.latency}ms`,
    `现在 ${snap.onlineCount} 人在线哦`,
    '点我右下角，能看到运行日志',
    snap.fileCount ? `已经存了 ${snap.fileCount} 个文件啦` : '文件广场还是空的呢'
  ]);
}

/** 新日志到达时的播报（只挑值得说话的） */
export function logTalk(entry) {
  if (!entry) return '';
  const msg = String(entry.msg || '').slice(0, 28);
  if (entry.type === 'error') return pick([`出错了：${msg}`, `注意，刚才有异常：${msg}`]);
  if (entry.type === 'warn') return pick([`提醒一下：${msg}`]);
  if (/上传/.test(msg)) return pick([`有人上传了东西：${msg}`]);
  if (/删除/.test(msg)) return pick([`有文件被删了：${msg}`]);
  if (/登录/.test(msg)) return pick([`有人登录了：${msg}`]);
  return '';
}

/** 面板里“运行状态”一栏要展示的键值对 */
export function statusRows(snap) {
  return [
    { label: '连接状态', value: snap.status, tone: snap.ready ? 'ok' : 'err' },
    { label: '接口延迟', value: `${snap.latency} ms`, tone: snap.latency > 800 ? 'warn' : 'ok' },
    { label: '在线人数', value: `${snap.onlineCount} 人${snap.guestCount ? `（游客 ${snap.guestCount}）` : ''}` },
    { label: '文件数量', value: `${snap.fileCount} 个` },
    { label: '存储占用', value: `${formatSize(snap.totalSize)} / ${formatSize(snap.quota)}` },
    { label: '最近同步', value: snap.lastSyncAt ? formatTimestamp(new Date(snap.lastSyncAt).toISOString()) : '—' },
    { label: '本次运行', value: formatDuration(snap.uptimeMs) },
    { label: '请求次数', value: String(snap.requests) },
    { label: '日志条数', value: `${snap.logs.length} 条` },
    { label: '数据源', value: SUPABASE.url.replace('https://', '') }
  ];
}