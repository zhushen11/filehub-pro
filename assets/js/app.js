/* ============================================================
   app.js · 组装层 / 应用入口
   ------------------------------------------------------------
   这是唯一的"知道所有模块"的地方：
   - 初始化各层
   - 路由（视图切换）
   - 事件编排（登录/登出/设置变化 → 界面如何响应）
   - 定时任务（同步、心跳、日志清理）
   依赖方向：app → ui → services → data → config
   ============================================================ */

import { $, $$ } from './utils.js';
import { state, on, setView } from './core/store.js';
import { VIEWS, TIMING, APP } from './config.js';

import { restoreSession, reconcileSession, restoreSupabaseSession, watchSession } from './services/authService.js';
import { translate } from './services/supabaseAuth.js';
import * as userService from './services/userService.js';
import * as fileService from './services/fileService.js';
import * as settingsService from './services/settingsService.js';
import * as logService from './services/logService.js';
import * as monitorService from './services/monitorService.js';
import { canAccessView } from './services/permission.js';

import { renderNav, markActiveView } from './ui/navUI.js';
import { initAuthUI } from './ui/authUI.js';
import { initFilesUI, renderFiles, updateStats } from './ui/filesUI.js';
import { initUploadUI } from './ui/uploadUI.js';
import { initDashboardUI, renderDashboard, tickUptime } from './ui/dashboardUI.js';
import { initUsersUI, renderUsers } from './ui/usersUI.js';
import { initNavAdminUI, renderNavList } from './ui/navAdminUI.js';
import { initSettingsUI, renderSettings } from './ui/settingsUI.js';
import { initChatUI, renderChatView } from './ui/chatUI.js';
import { initServerUI, renderServerView } from './ui/serverUI.js';
import { initIconCarousel } from './ui/iconCarousel.js';
import { bindDismissals } from './ui/modal.js';
import { toast } from './ui/toast.js';
import { mountPet } from './pet/petUI.js';

/* ================= 路由 ================= */
function navigate(view) {
  const target = VIEWS.includes(view) ? view : 'files';

  if (!canAccessView(target, state.session)) {
    toast(target === 'server' ? '无权限：仅超级管理员可访问' : '请先登录后再使用该功能', 'warn');
    if (target !== 'files') return navigate('files');
    return;
  }

  VIEWS.forEach((name) => {
    const el = $(`#view-${name}`);
    if (el) el.classList.toggle('hidden', name !== target);
  });

  setView(target);
  markActiveView(target);

  switch (target) {
    case 'files':
      renderFiles();
      updateStats();
      break;
    case 'dashboard':
      renderDashboard();
      monitorService.ping().catch(() => {});
      monitorService.refreshOnline().catch(() => {});
      break;
    case 'users':
      renderUsers();
      break;
    case 'navs':
      renderNavList();
      break;
    case 'settings':
      renderSettings();
      break;
    case 'chat':
      renderChatView();
      break;
    case 'privacy':
      break;
    case 'server':
      renderServerView();
      break;
    default:
      break;
  }
}

function bindRouter() {
  $$('.nav-item[data-view]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.dataset.view));
  });
  const topAvatar = $('#topbar-avatar');
  if (topAvatar) topAvatar.addEventListener('click', () => navigate('settings'));
}

/* ================= 数据同步 ================= */
async function loadAll() {
  await Promise.all([
    userService.refreshUsers(),
    fileService.refreshFiles(),
    settingsService.refreshSettings()
  ]);
  reconcileSession(state.users);
  monitorService.markSynced();
}

let syncing = false;
let logPullTick = 0;

async function sync() {
  if (syncing) return;
  syncing = true;
  try {
    await loadAll();
    /* 日志：登录后周期性回拉对齐，作为 realtime 推送断线/漏推的兜底；
       本地为空时立即拉一次，之后每 4 次同步（约 60s）补拉一次，保证各端看到同一份 */
    if (state.session) {
      logPullTick++;
      if (state.logs.length === 0 || logPullTick % 4 === 0) await logService.pull();
    }
    if (state.ui.view === 'dashboard') await monitorService.refreshOnline();
  } catch (err) {
    console.warn('[app] 同步失败:', err.message);
  } finally {
    syncing = false;
  }
}

/* ================= 定时任务 ================= */
function startTimers() {
  setInterval(sync, TIMING.sync);

  setInterval(() => {
    if (state.ui.view === 'dashboard') tickUptime();
  }, TIMING.uptime);

  setInterval(() => {
    if (state.ui.view === 'dashboard') monitorService.ping().catch(() => {});
  }, TIMING.ping);

  setInterval(() => {
    /* 在线状态需要登录身份，游客不上报 */
    if (state.session) monitorService.touchPresence().catch(() => {});
  }, TIMING.presence);

  setInterval(() => {
    logService.purgeIfAllowed();
  }, TIMING.logPurge);
}

/* ================= 事件编排 ================= */
function bindAppEvents() {
  on('session:changed', () => {
    renderNav();
    renderChatView();
    settingsService.applyBackground();
  });

  on('settings:changed', renderNav);

  on('avatar:changed', () => {
    renderNav();
    renderChatView();
  });

  on('auth:login', () => {
    navigate('dashboard');
    renderNav();
    sync();
  });

  on('auth:register', () => {
    navigate('dashboard');
    renderNav();
    sync();
  });

  on('auth:logout', () => {
    renderNav();
    toast('已退出登录', 'info');
    navigate('files');
  });

  on('auth:password-changed', () => toast('密码已更新', 'ok'));
}

/* ================= 启动 ================= */
async function boot() {
  bindRouter();
  initAuthUI();
  initFilesUI();
  initUploadUI();
  initDashboardUI();
  initUsersUI();
  initNavAdminUI();
  initSettingsUI();
  initChatUI();
  initServerUI();
  initIconCarousel();
  mountPet();
  bindDismissals(['auth-modal', 'add-user-modal', 'reset-modal', 'pass-modal', 'preview-modal', 'folder-modal']);
  bindAppEvents();

  restoreSession();
  /* OAuth 失败时 Supabase 会带着 error_description 回跳，这里把它说人话 */
  const oauthError =
    new URLSearchParams(window.location.hash.replace(/^#/, '')).get('error_description') ||
    new URLSearchParams(window.location.search).get('error_description');
  if (oauthError) {
    toast('登录失败：' + translate(decodeURIComponent(oauthError).replace(/\+/g, ' ')), 'err', 6000);
    history.replaceState(null, '', window.location.pathname);
  }
  /* GitHub 回跳 / 验证码登录后刷新页面：尝试接回 Supabase 会话。
     即使本地缓存了登录态也要对齐一次：SDK 会话若已过期/被清，清掉残留，
     避免界面显示已登录、上传等写操作却以匿名身份被 RLS 拒。 */
  watchSession();
  restoreSupabaseSession().catch(() => null);
  renderNav();
  settingsService.applyBackground();
  navigate('files');

  try {
    await loadAll();
    await logService.pull();
    logService.subscribeRealtime();
    await monitorService.ping();
    monitorService.touchPresence().catch(() => {});
    renderNav();
    settingsService.applyBackground();
    if (state.ui.view === 'files') {
      renderFiles();
      updateStats();
    }
  } catch (err) {
    console.error('[app] 初始化失败:', err);
    toast('初始化失败：' + err.message, 'err', 5000);
  }

  startTimers();
  window.__FILEHUB_BOOTED__ = true;
  console.info(`${APP.name} v${APP.version} 已启动 · 目标 ${TIMING.sync}ms 同步一次`);
}

window.addEventListener('unhandledrejection', (event) => {
  console.warn('[app] 未处理的 Promise 异常:', event.reason?.message || event.reason);
});

boot();