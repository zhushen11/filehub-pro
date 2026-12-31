/* ============================================================
   pet/petUI.js · 桌宠视图层（唯一碰 DOM 的宠物模块）
   ------------------------------------------------------------
   职责：把 petEngine 的状态画出来、把 petAssistant 的快照
   渲染成面板；自身不查数据库、不写业务状态。
   交互：单击=戳一下  双击/点气泡=打开面板  拖拽=挪位置
   ============================================================ */

import { $, escapeHtml, formatTimestamp, formatClock } from '../utils.js';
import { PET, STORAGE_KEYS } from '../config.js';
import { on, state } from '../core/store.js';
import { createPetEngine } from './petEngine.js';
import { collect, smallTalk, pokeTalk, logTalk, statusRows, greetTalk, welcomeLine } from './petAssistant.js';
import * as logService from '../services/logService.js';

const PANEL_TABS = [
  { id: 'status', label: '运行状态', icon: 'fa-heartbeat' },
  { id: 'online', label: '在线用户', icon: 'fa-users' },
  { id: 'logs', label: '实时日志', icon: 'fa-list-alt' }
];

const TYPE_TONE = { error: 'err', warn: 'warn', ok: 'ok', info: 'info' };

let engine = null;
let root = null;
let panelEl = null;
let bubbleEl = null;
let petEl = null;
let pawEl = null;

let panelOpen = false;
let activeTab = 'status';
let snapshot = null;
let refreshTimer = null;
let talkTimer = null;
let tickTimer = null;
let dragState = null;
let longPressTimer = null;
let longPressed = false;
let lastLogKey = '';
let autoScroll = true;

/* ---------------- 位置 ---------------- */
function loadPos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pet);
    if (!raw) return null;
    const pos = JSON.parse(raw);
    if (typeof pos.x === 'number' && typeof pos.y === 'number') return pos;
  } catch {
    /* 忽略损坏的本地记录 */
  }
  return null;
}

function savePos(pos) {
  try {
    localStorage.setItem(STORAGE_KEYS.pet, JSON.stringify(pos));
  } catch {
    /* 隐私模式下写不进去也不影响使用 */
  }
}

function clampPos(x, y) {
  const size = petEl ? petEl.offsetWidth : 120;
  const maxX = window.innerWidth - size - 8;
  const maxY = window.innerHeight - (petEl ? petEl.offsetHeight : 160) - 8;
  return { x: Math.min(Math.max(8, x), Math.max(8, maxX)), y: Math.min(Math.max(8, y), Math.max(8, maxY)) };
}

function applyPos(pos) {
  root.style.left = pos.x + 'px';
  root.style.top = pos.y + 'px';
  root.style.right = 'auto';
  root.style.bottom = 'auto';
}

/* ---------------- 气泡 ---------------- */
function showBubble(text) {
  if (!bubbleEl) return;
  if (!text) {
    bubbleEl.classList.remove('is-on');
    return;
  }
  bubbleEl.innerHTML =
    `<span class="pet-bubble-text">${escapeHtml(text)}</span>` +
    `<span class="pet-bubble-acts">
       <button class="pet-bubble-link" data-pet="panel" type="button">看状态</button>
     </span>`;
  bubbleEl.classList.add('is-on');
}

/* ---------------- 面板 ---------------- */
function panelShell() {
  return `
    <div class="pet-panel-mask" data-pet="close"></div>
    <section class="pet-panel" role="dialog" aria-label="桌宠助手">
      <header class="pet-panel-head">
        <div class="pet-panel-title"><i class="fa fa-paw"></i> 小鱼的助手</div>
        <div class="pet-panel-actions">
          <button class="pet-icon-btn" data-pet="refresh" title="刷新"><i class="fa fa-refresh"></i></button>
          <button class="pet-icon-btn" data-pet="close" title="关闭"><i class="fa fa-times"></i></button>
        </div>
      </header>
      <nav class="pet-tabs">
        ${PANEL_TABS.map(
          (t) =>
            `<button class="pet-tab${t.id === activeTab ? ' is-active' : ''}" data-pet="tab" data-tab="${t.id}" type="button">
               <i class="fa ${t.icon}"></i><span>${t.label}</span>
             </button>`
        ).join('')}
      </nav>
      <div class="pet-panel-body" id="pet-panel-body">
        <div class="pet-loading"><i class="fa fa-spinner fa-spin"></i> 正在读取…</div>
      </div>
      <footer class="pet-panel-foot">
        <span>数据来源：Supabase · 实时订阅</span>
        <span class="pet-foot-actions">
          <button class="pet-text-btn" data-pet="hide" type="button">让它休息</button>
        </span>
      </footer>
    </section>`;
}

function renderPanel() {
  const body = $('#pet-panel-body');
  if (!body || !snapshot) return;

  if (activeTab === 'status') {
    body.innerHTML = `
      <div class="pet-status-hero ${snapshot.ready ? 'is-ok' : 'is-err'}">
        <div class="pet-hero-dot"></div>
        <div>
          <div class="pet-hero-title">${escapeHtml(snapshot.status)}</div>
          <div class="pet-hero-sub">延迟 ${snapshot.latency}ms · 已运行 ${formatDurationShort(snapshot.uptimeMs)}</div>
        </div>
      </div>
      <ul class="pet-kv">
        ${statusRows(snapshot)
          .map(
            (row) => `<li><span>${escapeHtml(row.label)}</span>
              <b class="${row.tone ? 'tone-' + row.tone : ''}">${escapeHtml(row.value)}</b></li>`
          )
          .join('')}
      </ul>`;
    return;
  }

  if (activeTab === 'online') {
    const list = snapshot.online;
    body.innerHTML = list.length
      ? `<ul class="pet-online">${list
          .map(
            (u) => `<li>
              <span class="pet-dot"></span>
              <span class="pet-online-name">${escapeHtml(u.username)}${u.self ? '<em>我</em>' : ''}</span>
              <span class="pet-online-meta">${u.sessions > 1 ? u.sessions + ' 个标签页 · ' : ''}${agoText(u.lastActive)}</span>
            </li>`
          )
          .join('')}</ul>`
      : `<div class="pet-empty"><i class="fa fa-user-o"></i> 暂无其他在线用户</div>`;
    return;
  }

  const logs = snapshot.logs.slice(-40).reverse();
  body.innerHTML = `
    <div class="pet-log-bar">
      <span>最近 ${logs.length} 条</span>
      <label class="pet-switch"><input type="checkbox" data-pet="autoscroll" ${autoScroll ? 'checked' : ''}> 自动滚到最新</label>
    </div>
    ${
      logs.length
        ? `<ul class="pet-logs">${logs
            .map(
              (l) => `<li class="tone-${TYPE_TONE[l.type] || 'info'}">
                <span class="pet-log-time">${escapeHtml(l.t || formatClock())}</span>
                <span class="pet-log-msg">${escapeHtml(l.msg)}</span>
              </li>`
            )
            .join('')}</ul>`
        : `<div class="pet-empty"><i class="fa fa-list-alt"></i> 还没有日志</div>`
    }`;
}

function formatDurationShort(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h) return `${h} 小时 ${m} 分`;
  if (m) return `${m} 分 ${total % 60} 秒`;
  return `${total} 秒`;
}

function agoText(ts) {
  const diff = Math.max(0, Date.now() - (ts || 0));
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s} 秒前活跃`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} 分钟前活跃`;
  return formatTimestamp(new Date(ts).toISOString());
}

/* ---------------- 数据刷新 ---------------- */
async function refresh(showSpinner = false) {
  if (showSpinner) {
    const body = $('#pet-panel-body');
    if (body) body.innerHTML = `<div class="pet-loading"><i class="fa fa-spinner fa-spin"></i> 正在读取…</div>`;
  }
  try {
    snapshot = await collect();
  } catch (err) {
    console.warn('[petUI] 快照读取失败:', err.message);
    return;
  }
  if (panelOpen) renderPanel();
  updateBadge();
}

function updateBadge() {
  const badge = $('.pet-badge', root);
  if (!badge || !snapshot) return;
  badge.textContent = snapshot.onlineCount > 0 ? String(snapshot.onlineCount) : '';
  badge.classList.toggle('is-off', snapshot.onlineCount === 0);
}

/* ---------------- 开关面板 ---------------- */
function openPanel() {
  if (!panelEl) return;
  panelOpen = true;
  panelEl.classList.add('is-open');
  renderPanel();
  refresh(true);
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => refresh(false), PET.panelRefreshMs);
}

function closePanel() {
  if (!panelEl) return;
  panelOpen = false;
  panelEl.classList.remove('is-open');
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = null;
}

/* ---------------- 动画素材 ----------------
 * 单张透明立绘：呼吸/浮动/睡眠/弹跳均由 CSS 近似实现；点击回应只加弹跳类，
 * 不再切换逐帧素材。素材加载失败时降级为静态立绘，绝不留破图。
 */
let animEl = null;
let currentAnim = '';
let pokeTimer = null;

function showAnim(url) {
  if (!animEl || !url) return;
  if (currentAnim === url) return;
  currentAnim = url;
  animEl.src = url;
}

function playClick() {
  if (!root) return;
  root.classList.remove('is-poked');
  // 强制回流后再加类，保证重复点击也能重新触发弹跳动画
  void root.offsetWidth;
  root.classList.add('is-poked');
  if (pokeTimer) clearTimeout(pokeTimer);
  pokeTimer = setTimeout(() => root.classList.remove('is-poked'), PET.anim.clickHoldMs);
}

function bindAnimFallback() {
  if (!animEl) return;
  animEl.addEventListener('error', () => {
    if (animEl.dataset.fb) return;
    animEl.dataset.fb = '1';
    animEl.src = PET.anim.fallback;
  });
}

/* ---------------- 拖拽 ---------------- */
function clearLongPress() {
  if (longPressTimer) clearTimeout(longPressTimer);
  longPressTimer = null;
  longPressed = false;
}

function bindDrag() {
  petEl.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const rect = root.getBoundingClientRect();
    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      moved: false
    };
    longPressed = false;
    petEl.setPointerCapture?.(event.pointerId);
    root.classList.add('is-dragging');
    // 长按 500ms 直接打开助手面板（手机上双击不好触发，长按更稳）
    longPressTimer = setTimeout(() => {
      longPressed = true;
      openPanel();
    }, 500);
  });

  window.addEventListener('pointermove', (event) => {
    if (!dragState) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > 5) {
      dragState.moved = true;
      clearLongPress();
      engine.dragStart();
      showBubble(null);
    }
    if (!dragState.moved) return;
    const pos = clampPos(dragState.originLeft + dx, dragState.originTop + dy);
    applyPos(pos);
    dragState.pos = pos;
    const tilt = Math.max(-10, Math.min(10, dx / 12));
    root.style.setProperty('--pet-tilt', tilt + 'deg');
  });

  window.addEventListener('pointerup', () => {
    if (!dragState) return;
    const moved = dragState.moved;
    const pos = dragState.pos;
    const wasLong = longPressed;
    dragState = null;
    clearLongPress();
    root.classList.remove('is-dragging');
    root.style.setProperty('--pet-tilt', '0deg');
    if (!moved && !wasLong) {
      engine.poke();
      if (snapshot) engine.say(pokeTalk(snapshot), 4500);
      return;
    }
    engine.dragEnd();
    if (pos) savePos(pos);
  });
}

/* ---------------- 挂载 ---------------- */
export function mountPet() {
  root = $('#pet-root');
  if (!root || !PET.enabled) return;

  root.innerHTML = `
    <div class="pet-bubble" id="pet-bubble"></div>
    <button class="pet-body" id="pet-body" type="button" aria-label="桌宠助手">
      <span class="pet-badge"></span>
      <img class="pet-img" alt="" draggable="false">
    </button>
    <button class="pet-gear" data-pet="panel" type="button" title="助手面板" aria-label="打开助手面板"><i class="fa fa-cog"></i></button>
    <button class="pet-paw" id="pet-paw" type="button" title="召回桌宠"><i class="fa fa-paw"></i></button>
    <div class="pet-panel-wrap" id="pet-panel-wrap">${panelShell()}</div>`;

  petEl = $('#pet-body');
  bubbleEl = $('#pet-bubble');
  pawEl = $('#pet-paw');
  panelEl = $('#pet-panel-wrap');
  animEl = $('.pet-img', root);

  engine = createPetEngine({ sleepAfterMs: PET.sleepAfterMs });

  /* 位置：存档可能是别的屏幕尺寸下拖出来的，一律重新夹回可视范围，
     否则手机上桌宠会跑到屏外（表现为“桌宠不见了”）。 */
  const stored = loadPos();
  const place = () => {
    const base = stored || {
      x: window.innerWidth - (petEl.offsetWidth || 120) - 24,
      y: window.innerHeight - (petEl.offsetHeight || 160) - 24
    };
    applyPos(clampPos(base.x, base.y));
  };
  place();
  setTimeout(place, 0);
  window.addEventListener('resize', () => {
    const rect = root.getBoundingClientRect();
    applyPos(clampPos(rect.left, rect.top));
  });

  engine.on(({ type, state }) => {
    root.dataset.mode = state.mode;
    root.dataset.mood = state.mood;
    if (type === 'speech') showBubble(state.speech);
    else if (type === 'poke') playClick();
  });

  bindAnimFallback();
  showAnim(PET.anim.idle);
  bindDrag();

  petEl.addEventListener('dblclick', openPanel);

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-pet]');
    if (!el) return;
    const action = el.dataset.pet;
    if (action === 'panel') openPanel();
    else if (action === 'close') closePanel();
    else if (action === 'refresh') refresh(true);
    else if (action === 'hide') hidePet();
    else if (action === 'tab' && el.dataset.tab) {
      activeTab = el.dataset.tab;
      root.querySelectorAll('.pet-tab').forEach((btn) => btn.classList.toggle('is-active', btn === el));
      renderPanel();
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-pet="autoscroll"]')) autoScroll = event.target.checked;
  });

  pawEl.addEventListener('click', showPet);

  /* 事件订阅：状态变化 → 说话/提醒 */
  on('logs:changed', (logs) => {
    const last = logs[logs.length - 1];
    if (!last) return;
    const key = `${last.t || ''}|${last.msg}`;
    if (key === lastLogKey) return;
    lastLogKey = key;
    if (panelOpen && activeTab === 'logs') renderPanel();
    const line = logTalk(last);
    if (line && last.type !== 'info') engine.alert(line);
    else if (line) engine.say(line, 4000);
  });

  /* 登录 / 退出时：桌宠说话 + 往实时日志里留一条 */
  const GREET_KEY = 'filehub.pet.greeted.v1';
  function greetedBefore(name) {
    try {
      const arr = JSON.parse(sessionStorage.getItem(GREET_KEY) || '[]');
      return Array.isArray(arr) && arr.includes(name);
    } catch {
      return false;
    }
  }
  function markGreeted(name) {
    try {
      const arr = JSON.parse(sessionStorage.getItem(GREET_KEY) || '[]');
      const next = (Array.isArray(arr) ? arr : []).concat(name).slice(-20);
      sessionStorage.setItem(GREET_KEY, JSON.stringify(next));
    } catch {
      /* 隐私模式忽略 */
    }
  }

  on('auth:login', (session) => {
    const name = session?.username || '朋友';
    const born = Date.parse(session?.createdAt || '');
    /* 建档在 10 分钟内 → 当作刚注册的新朋友；否则是老朋友 */
    const isNew = Number.isFinite(born)
      ? Date.now() - born < 10 * 60 * 1000
      : !greetedBefore(name);
    markGreeted(name);
    engine.say(greetTalk(name, isNew), 6500);
    logService.addAs('小鱼', welcomeLine(name, isNew), 'ok');
  });

  on('auth:logout', () => {
    logService.addAs('小鱼', '有人退出了，小鱼继续看家', 'info');
  });

  on('metrics:changed', (metrics) => {
    root.dataset.online = metrics.ready ? '1' : '0';
    if (!metrics.ready && snapshot?.ready) engine.alert('数据库连不上了，我去看看');
  });

  on('files:changed', () => {
    if (panelOpen) refresh(false);
  });

  /* 定时：待机闲聊 + 睡眠判定 + 面板数据兜底刷新 */
  tickTimer = setInterval(() => engine.tick(), 15000);
  talkTimer = setInterval(async () => {
    if (panelOpen || document.hidden || engine.state.speech) return;
    if (!snapshot) await refresh(false);
    engine.say(smallTalk(snapshot), PET.talkHoldMs);
  }, PET.talkEveryMs);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showBubble(null);
  });

  if (isPetHidden()) root.classList.add('is-hidden');

  refresh(false);
  setTimeout(() => {
    if (!engine.state.speech) engine.say('点我戳一下，长按我打开助手面板～', 6000);
  }, 1200);

  /* 游客第一次到访：只在本地日志里留个脚印，不入库 */
  if (!state.session) {
    setTimeout(() => logService.addAs('小鱼', '有客人路过，小鱼在门口打了个招呼', 'info'), 2600);
  }
}

function hidePet() {
  closePanel();
  localStorage.setItem(STORAGE_KEYS.petHidden, '1');
  root.classList.add('is-hidden');
}

function showPet() {
  localStorage.removeItem(STORAGE_KEYS.petHidden);
  root.classList.remove('is-hidden');
  engine.wake();
  engine.say('我回来啦', 3000);
}

export function isPetHidden() {
  return localStorage.getItem(STORAGE_KEYS.petHidden) === '1';
}
