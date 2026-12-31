/* ============================================================
   ui/navUI.js · 顶部导航
   ------------------------------------------------------------
   只做"根据状态画导航"，不含权限判断逻辑（策略在 permission.js）。
   自定义导航用签名比对，内容没变就不重建 DOM，避免同步时闪烁。
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state } from '../core/store.js';
import { isLoggedIn, isSuper, isAdmin, roleShort } from '../services/permission.js';
import * as avatarService from '../services/avatarService.js';
import { NAV_PRESET, ROLE } from '../config.js';

let lastCustomSignature = '';

function toggle(id, visible) {
  const el = $(`#${id}`);
  if (el) el.classList.toggle('hidden', !visible);
}

/** 顶部头像：有自定义头像显示图片，否则首字 */
function renderTopAvatar(session) {
  const textEl = $('#topbar-avatar-text');
  const imgEl = $('#topbar-avatar-img');
  if (!imgEl || !textEl) return;
  textEl.textContent = (session.username || '?').slice(0, 1).toUpperCase();
  const url = avatarService.getAvatarUrl(session.uid);
  if (!url) {
    imgEl.classList.add('hidden');
    return;
  }
  imgEl.onerror = () => imgEl.classList.add('hidden');
  imgEl.onload = () => imgEl.classList.remove('hidden');
  imgEl.src = url;
}

export function renderNav() {
  const session = state.session;
  const logged = isLoggedIn(session);

  toggle('nav-dashboard', logged);
  toggle('nav-privacy', logged);
  toggle('nav-settings', logged);
  toggle('nav-admin-files', isAdmin(session));
  /* 聊天：普通用户与超管可见，管理员不可见 */
  toggle('nav-chat', logged && session.role !== ROLE.ADMIN);
  toggle('nav-users', isAdmin(session));
  toggle('nav-navs', isAdmin(session));
  toggle('nav-server', isSuper(session));
  toggle('user-area-guest', !logged);
  toggle('user-area-login', logged);

  if (logged) {
    const nameEl = $('#topbar-username');
    const roleEl = $('#topbar-role');
    if (nameEl) nameEl.textContent = session.username;
    renderTopAvatar(session);
    if (roleEl) {
      roleEl.textContent = roleShort(session.role);
      roleEl.className = `text-xs ${
        isSuper(session) ? 'text-amber-300' : isAdmin(session) ? 'text-indigo-300' : 'text-slate-400'
      }`;
    }
  }

  renderCustomNavs();
}

function renderCustomNavs() {
  const links = [...NAV_PRESET, ...(state.settings.navLinks || [])];
  const signature = links.map((l) => `${l.name}|${l.url}|${l.icon}|${l.target}`).join('~');
  if (signature === lastCustomSignature) return;
  lastCustomSignature = signature;

  const box = $('#custom-navs');
  if (!box) return;
  box.innerHTML = links
    .map(
      (l, i) => `<div class="nav-item" data-custom-index="${i}" title="${escapeHtml(l.url || '')}">
        <i class="fa ${escapeHtml(l.icon || 'fa-link')}"></i><span>${escapeHtml(l.name || '')}</span>
      </div>`
    )
    .join('');

  box.querySelectorAll('[data-custom-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const link = links[Number(el.dataset.customIndex)];
      if (link?.url) window.open(link.url, link.target || '_self');
    });
  });
}

/** 高亮当前视图 */
export function markActiveView(view) {
  document.querySelectorAll('.nav-item[data-view]').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === view);
  });
}