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

/** 跟着一天的时间走的问候 */
function timeGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return '早上好呀，今天也要好好存文件～';
  if (h >= 9 && h < 12) return '上午好，我把鲸鱼耳朵竖起来了';
  if (h >= 12 && h < 14) return '中午啦，吃饭前记得保存进度';
  if (h >= 14 && h < 18) return '下午有点困，我可以陪你说说话';
  if (h >= 18 && h < 22) return '天黑了，小鱼把灯留着';
  return '这么晚还不睡？我陪你把这些存完';
}

/** 主动搭话：按当前状态挑一句最有信息量的 */
export function smallTalk(snap) {
  if (!snap) return timeGreeting();
  if (!snap.ready) {
    return pick([
      '连不上数据库…我先蹲着',
      '网络好像卡住了，要不要刷新看看',
      '连接断了，我在等它回来',
      '信号不好，我先把尾巴收起来'
    ]);
  }
  const pool = [
    timeGreeting(),
    '我把鲸鱼耳朵竖起来了，有事叫我',
    '小科管技术，我管可爱，分工明确',
    '长按我就能打开助手面板哦',
    '想找文件的话，上面有搜索框',
    '刚把日志清干净，感觉清爽多了',
    '我尾巴上的水珠是刚洗的，不是漏水',
    '优盘、硬盘、网盘……都不如我这个桶',
    '有客人来的时候我会打招呼的',
    '别把密码写进文件名里呀',
    `延迟 ${snap.latency}ms，${snap.status}`,
    `已经发了 ${snap.requests} 次请求，一次没落`
  ];
  if (snap.fileCount === 0) pool.push('文件广场还是空的，你可以当第一个上传的人');
  if (snap.onlineCount >= 3) pool.push(`现在 ${snap.onlineCount} 人在一起逛，热闹`);
  if (snap.onlineCount === 1) pool.push('现在只有你和我，安静得能听见海浪');
  if (snap.latency > 800) pool.push(`网络有点慢（${snap.latency}ms），我等等它`);
  if (snap.totalSize > 0) pool.push(`已经存了 ${snap.fileCount} 个文件，共 ${formatSize(snap.totalSize)}`);
  if (snap.latestFile) pool.push(`最新那个是「${snap.latestFile}」，我看见了`);
  if (snap.uptimeMs > 3600000) pool.push(`你已经在这儿待了 ${formatDuration(snap.uptimeMs)}`);
  return pick(pool);
}

/** 被戳一下时的回应 */
export function pokeTalk(snap) {
  const pool = [
    '诶？我在呢',
    '诶嘿～',
    '别戳啦，尾巴会痒的',
    '我在我在，一直都在',
    '戳我三次会掉小鱼干（骗你的）',
    '今天也是被戳的一天',
    '有事情就直接说嘛',
    '我刚眯了一下，被你叫醒了',
    '点我右下角，能看到实时日志'
  ];
  if (snap) {
    pool.push(
      `要我看看状态吗？延迟 ${snap.latency}ms`,
      `现在 ${snap.onlineCount} 人在线哦`,
      snap.fileCount ? `已经存了 ${snap.fileCount} 个文件啦` : '文件广场还是空的呢'
    );
  }
  return pick(pool);
}

/** 登录/注册时桌宠说的话 */
export function greetTalk(name, isNew = false) {
  const who = name || '朋友';
  if (isNew) {
    return pick([`欢迎新朋友 ${who}！`, `${who} 第一次来吧？随便逛～`, `${who} 你好呀，我是小鱼`]);
  }
  return pick([`欢迎回来，${who}！`, `${who} 回来啦，灯一直给你留着`, `又见面了，${who}`]);
}

/** 写进实时日志的那句欢迎语 */
export function welcomeLine(name, isNew = false) {
  const who = name || '朋友';
  if (isNew) return `${who} 第一次来到文件广场，欢迎～`;
  return pick([`欢迎 ${who} 回来，今天也一起好好存文件吧`, `${who} 上线啦，小鱼把门开着`]);
}

/** 新日志到达时的播报（只挑值得说话的） */
export function logTalk(entry) {
  if (!entry) return '';
  const msg = String(entry.msg || '').slice(0, 28);
  if (/^\[小鱼\]/.test(msg)) return '';
  if (entry.type === 'error') return pick([`出错了：${msg}`, `注意，刚才有异常：${msg}`]);
  if (entry.type === 'warn') return pick([`提醒一下：${msg}`]);
  if (/上传/.test(msg)) return pick([`有人上传了东西：${msg}`, `新文件到货：${msg}`]);
  if (/删除/.test(msg)) return pick([`有文件被删了：${msg}`]);
  if (/公开/.test(msg)) return pick([`公开清单变了：${msg}`]);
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