/* ============================================================
   ui/navAdminUI.js · 自定义导航管理
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state, on } from '../core/store.js';
import * as settingsService from '../services/settingsService.js';
import { toast } from './toast.js';
import * as logService from '../services/logService.js';

export function renderNavList() {
  const box = $('#nav-list');
  if (!box) return;
  const links = state.settings.navLinks || [];

  if (!links.length) {
    box.innerHTML = '<div class="px-5 py-8 text-center text-slate-500 text-sm">暂无自定义导航，添加后显示在顶部导航栏</div>';
    return;
  }

  box.innerHTML = links
    .map(
      (link, index) => `<div class="px-5 py-3.5 flex items-center gap-3">
        <i class="fa ${escapeHtml(link.icon || 'fa-link')} text-indigo-400 w-6"></i>
        <div class="flex-1 min-w-0">
          <div class="text-slate-200 font-medium">${escapeHtml(link.name)}</div>
          <div class="text-xs text-slate-500 truncate">${escapeHtml(link.url)}</div>
        </div>
        <button data-remove-index="${index}"
          class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 transition">
          <i class="fa fa-trash-o"></i> 删除</button>
      </div>`
    )
    .join('');
}

async function addNav() {
  const name = $('#nav-name').value.trim();
  const url = $('#nav-url').value.trim();
  const icon = $('#nav-icon').value.trim() || 'fa-link';

  if (!name) return toast('请输入按钮名称', 'warn');
  if (!url) return toast('请输入链接地址（如 about.html 或 https://…）', 'warn');

  try {
    await settingsService.addNavLink({ name, url, icon, target: '_self' });
    ['#nav-name', '#nav-url', '#nav-icon'].forEach((sel) => ($(sel).value = ''));
    toast('导航已添加', 'ok');
    logService.add(`新增导航「${name}」`, 'ok');
  } catch (err) {
    toast('添加失败：' + err.message, 'err');
  }
}

async function removeNav(index) {
  if (!confirm('确定删除该导航按钮吗？')) return;
  try {
    await settingsService.removeNavLink(index);
    toast('导航已删除', 'ok');
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
  }
}

export function initNavAdminUI() {
  $('#btn-add-nav').addEventListener('click', addNav);
  $('#nav-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-index]');
    if (button) removeNav(Number(button.dataset.removeIndex));
  });

  on('settings:changed', renderNavList);
  on('session:changed', renderNavList);
}