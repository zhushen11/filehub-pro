/* ============================================================
   ui/toast.js · 轻提示
   ============================================================ */

import { $ } from '../utils.js';

const ICONS = { ok: 'fa-check-circle', err: 'fa-exclamation-circle', warn: 'fa-exclamation-triangle', info: 'fa-info-circle' };

export function toast(message, type = 'info', duration = 2600) {
  const box = $('#toast-box');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="fa ${ICONS[type] || ICONS.info} mr-1.5"></i>${message}`;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all .2s';
    setTimeout(() => el.remove(), 220);
  }, duration);
}