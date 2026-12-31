/* ============================================================
   core/store.js · 状态层（单一数据源 + 事件总线）
   ------------------------------------------------------------
   规则：
   1. 只有 service 层可以写 state；
   2. UI 层只能读 state + 订阅事件，不允许直接改 state；
   3. 事件名统一 "域:动作"，UI 依据事件做最小重绘。
   ============================================================ */

const listeners = new Map();
const signatures = { users: '', files: '', settings: '' };

/** 便宜的变更检测：内容没变就不广播，避免定时同步造成无谓重绘 */
function sign(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return String(Date.now());
  }
}

export const state = {
  /* 会话 */
  session: null,
  /* 刚上传的头像缓存 {uid, dataUrl}，避免同路径 URL 被缓存读到旧图 */
  avatarCache: { uid: '', dataUrl: '' },
  /* 会话级头像破缓存戳；持久版本戳缺失时兜底使用 */
  avatarBust: Date.now(),
  /* 数据快照 */
  users: [],
  files: [],
  settings: { globalBg: '', navLinks: [], featured: [] },
  /* 运行指标 */
  metrics: {
    latency: 0,
    status: '正在连接…',
    ready: false,
    requests: 0,
    online: 0,
    startedAt: Date.now(),
    lastSyncAt: 0
  },
  /* 界面状态 */
  ui: { view: 'files', viewMode: 'grid' },
  /* 日志缓冲 */
  logs: []
};

/* ---------- 事件 ---------- */
export function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => off(event, handler);
}

export function off(event, handler) {
  const set = listeners.get(event);
  if (set) set.delete(handler);
}

export function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  set.forEach((handler) => {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[store] 事件处理失败: ${event}`, err);
    }
  });
}

/* ---------- 写入 ---------- */
export function setSession(session) {
  state.session = session;
  emit('session:changed', session);
}

export function setUsers(users) {
  state.users = users;
  const sig = sign(users);
  if (sig === signatures.users) return;
  signatures.users = sig;
  emit('users:changed', users);
}

export function setFiles(files) {
  state.files = files;
  const sig = sign(files);
  if (sig === signatures.files) return;
  signatures.files = sig;
  emit('files:changed', files);
}

export function setSettings(settings) {
  state.settings = Object.assign({ globalBg: '', navLinks: [], featured: [] }, settings);
  const sig = sign(state.settings);
  if (sig === signatures.settings) return;
  signatures.settings = sig;
  emit('settings:changed', state.settings);
}

export function patchMetrics(patch) {
  Object.assign(state.metrics, patch);
  emit('metrics:changed', state.metrics);
}

export function setView(view) {
  state.ui.view = view;
  emit('view:changed', view);
}

export function setViewMode(mode) {
  state.ui.viewMode = mode;
  emit('viewmode:changed', mode);
}

export function setLogs(logs) {
  state.logs = logs;
  emit('logs:changed', logs);
}

/* ---------- 读取辅助 ---------- */
export const isLoggedIn = () => !!state.session;
export const isSuper = () => state.session?.role === 'super';
export const isAdmin = () => state.session?.role === 'admin' || isSuper();