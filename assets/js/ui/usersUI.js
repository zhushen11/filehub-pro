/* ============================================================
   ui/usersUI.js · 用户管理
   ------------------------------------------------------------
   表格行按钮同样走 data-action 委托，用户名不会被拼进 HTML 事件里。
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state, on } from '../core/store.js';
import { ROLE } from '../config.js';
import { canCreateAdmin, canResetPassword, canDeleteUser, canChangeRole } from '../services/permission.js';
import * as userService from '../services/userService.js';
import { open, close, showError, hideError } from './modal.js';
import { toast } from './toast.js';
import * as logService from '../services/logService.js';

let resetTarget = '';

function roleTag(role) {
  if (role === ROLE.SUPER) {
    return '<span class="tag bg-amber-500/15 text-amber-300 border border-amber-500/20"><i class="fa fa-crown mr-1"></i>超级管理员</span>';
  }
  if (role === ROLE.ADMIN) {
    return '<span class="tag bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">普通管理员</span>';
  }
  return '<span class="tag bg-slate-500/15 text-slate-300 border border-slate-500/20">普通用户</span>';
}

function rowHtml(user) {
  const isSelf = state.session?.username === user.username;
  const actions = [];
  if (canResetPassword(user, state.session)) {
    actions.push(`<button data-action="reset" data-username="${escapeHtml(user.username)}"
      class="mr-2 text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition">
      <i class="fa fa-undo"></i> 重置密码</button>`);
  }
  if (canChangeRole(user, state.session)) {
    const toAdmin = user.role !== ROLE.ADMIN;
    actions.push(`<button data-action="role" data-username="${escapeHtml(user.username)}" data-role="${toAdmin ? ROLE.ADMIN : ROLE.USER}"
      class="mr-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 transition">
      <i class="fa ${toAdmin ? 'fa-arrow-up' : 'fa-arrow-down'}"></i> ${toAdmin ? '设为管理员' : '降为普通用户'}</button>`);
  }
  if (canDeleteUser(user, state.session)) {
    actions.push(`<button data-action="delete" data-username="${escapeHtml(user.username)}"
      class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 transition">
      <i class="fa fa-trash-o"></i> 删除</button>`);
  }

  return `<tr class="border-b border-white/5 hover:bg-white/5 transition">
    <td class="px-5 py-3.5">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-full ${user.role === ROLE.SUPER ? 'bg-gradient-to-br from-amber-400 to-orange-500' : 'bg-gradient-to-br from-indigo-500 to-purple-500'} flex items-center justify-center text-white text-xs"><i class="fa fa-user"></i></div>
        <div>
          <div class="text-slate-100 font-medium">${escapeHtml(user.username)}${isSelf ? '<span class="ml-2 text-xs text-indigo-300">(我)</span>' : ''}</div>
          <div class="text-xs text-slate-500 md:hidden">${escapeHtml(user.createdAt)}</div>
        </div>
      </div>
    </td>
    <td class="px-5 py-3.5">${roleTag(user.role)}</td>
    <td class="px-5 py-3.5 hidden md:table-cell text-slate-500 text-xs">${escapeHtml(user.createdAt)}</td>
    <td class="px-5 py-3.5 text-right whitespace-nowrap">
      ${actions.length ? actions.join('') : '<span class="text-xs text-slate-600">—</span>'}
    </td>
  </tr>`;
}

export function renderUsers() {
  const tbody = $('#user-list');
  if (!tbody) return;

  const addBtn = $('#btn-add-user');
  addBtn.classList.toggle('hidden', !canCreateAdmin(state.session));

  const list = userService.listVisibleUsers();
  tbody.innerHTML = list.length
    ? list.map(rowHtml).join('')
    : '<tr><td colspan="4" class="px-5 py-10 text-center text-slate-500 text-sm">暂无可管理的账号</td></tr>';
}

function bindTable() {
  $('#user-list').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const username = button.dataset.username;

    if (button.dataset.action === 'reset') {
      resetTarget = username;
      $('#reset-target').textContent = username;
      $('#reset-pass').value = '';
      hideError('reset-err');
      open('reset-modal');
      return;
    }

    if (button.dataset.action === 'role') {
      const role = button.dataset.role;
      const label = role === ROLE.ADMIN ? '管理员' : '普通用户';
      if (!confirm(`确定把「${username}」设为${label}吗？`)) return;
      try {
        await userService.setRole(username, role);
        toast(`已设为${label}`, 'ok');
        logService.add(`把「${username}」设为${label}`, 'warn');
      } catch (err) {
        toast('操作失败：' + err.message, 'err');
      }
      return;
    }

    if (button.dataset.action === 'delete') {
      if (!confirm(`确定删除用户「${username}」吗？其上传的文件仍会保留。`)) return;
      try {
        await userService.removeUser(username);
        toast('账号已删除', 'ok');
        logService.add(`删除账号「${username}」`, 'warn');
      } catch (err) {
        toast('删除失败：' + err.message, 'err');
      }
    }
  });
}

async function submitAddUser() {
  hideError('au-err');
  const username = $('#au-user').value.trim();
  const password = $('#au-pass').value;

  try {
    await userService.createAdmin(username, password);
    close('add-user-modal');
    toast(`已创建管理员：${username}`, 'ok');
    logService.add(`新增管理员「${username}」`, 'ok');
  } catch (err) {
    showError('au-err', err.message);
  }
}

async function submitReset() {
  hideError('reset-err');
  const password = $('#reset-pass').value;
  try {
    await userService.resetPassword(resetTarget, password);
    close('reset-modal');
    toast(`已重置「${resetTarget}」的密码`, 'ok');
    logService.add(`重置了「${resetTarget}」的密码`, 'warn');
  } catch (err) {
    showError('reset-err', err.message);
  }
}

export function initUsersUI() {
  bindTable();

  $('#btn-add-user').addEventListener('click', () => {
    $('#au-user').value = '';
    $('#au-pass').value = '';
    hideError('au-err');
    open('add-user-modal');
  });
  $('#cancel-au').addEventListener('click', () => close('add-user-modal'));
  $('#confirm-au').addEventListener('click', submitAddUser);

  $('#cancel-reset').addEventListener('click', () => close('reset-modal'));
  $('#confirm-reset').addEventListener('click', submitReset);

  on('users:changed', renderUsers);
  on('session:changed', renderUsers);
}