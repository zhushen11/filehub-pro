/* ============================================================
   ui/modal.js · 弹窗控制
   ------------------------------------------------------------
   统一 open/close，避免各处直接写 element.style.display。
   ============================================================ */

import { $ } from '../utils.js';

export function open(id) {
  const modal = $(`#${id}`);
  if (!modal) return;
  modal.style.display = 'flex';
  modal.classList.add('fade-in');
}

export function close(id) {
  const modal = $(`#${id}`);
  if (!modal) return;
  modal.style.display = 'none';
}

export function closeAll() {
  document.querySelectorAll('.modal-mask').forEach((m) => {
    m.style.display = 'none';
  });
}

/** 点遮罩关闭 + Esc 关闭（只在 mask 自身被点时触发） */
export function bindDismissals(ids) {
  ids.forEach((id) => {
    const modal = $(`#${id}`);
    if (!modal) return;
    modal.addEventListener('click', (event) => {
      if (event.target === modal) close(id);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAll();
  });
}

/** 表单错误提示（同一个元素复用） */
export function showError(id, message) {
  const el = $(`#${id}`);
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
}

export function hideError(id) {
  const el = $(`#${id}`);
  if (!el) return;
  el.textContent = '';
  el.classList.add('hidden');
}