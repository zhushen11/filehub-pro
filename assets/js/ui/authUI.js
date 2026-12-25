/* ============================================================
   ui/authUI.js · 登录 / 注册 / 修改密码
   ------------------------------------------------------------
   只处理表单交互与错误提示；
   "登录成功后该跳哪、导航怎么变"由 app.js 订阅 auth:* 事件处理。
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { open, close, showError, hideError } from './modal.js';
import { toast } from './toast.js';
import * as authService from '../services/authService.js';

function setTab(tab) {
  const loginTab = tab === 'login';
  $('#form-login').classList.toggle('hidden', !loginTab);
  $('#form-reg').classList.toggle('hidden', loginTab);

  const base = 'flex-1 py-2 rounded-lg font-medium text-sm transition ';
  $('#tab-login').className = base + (loginTab ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-white/5');
  $('#tab-reg').className = base + (!loginTab ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-white/5');
}

function openAuth(tab) {
  open('auth-modal');
  setTab(tab || 'login');
  hideError('login-err');
  hideError('reg-err');
}

async function submitLogin() {
  const username = $('#login-user').value.trim();
  const password = $('#login-pass').value;
  hideError('login-err');

  if (!username || !password) {
    showError('login-err', '请输入账号和密码');
    return;
  }

  const button = $('#btn-login');
  button.disabled = true;
  try {
    const session = await authService.login(username, password);
    $('#login-pass').value = '';
    close('auth-modal');
    toast(`欢迎回来，${escapeHtml(session.username)}`, 'ok');
  } catch (err) {
    showError('login-err', err.message);
  } finally {
    button.disabled = false;
  }
}

async function submitRegister() {
  hideError('reg-err');
  const username = $('#reg-user').value.trim();
  const password = $('#reg-pass').value;
  const confirm = $('#reg-pass2').value;
  const button = $('#btn-reg');

  button.disabled = true;
  try {
    const session = await authService.register(username, password, confirm);
    $('#reg-pass').value = '';
    $('#reg-pass2').value = '';
    close('auth-modal');
    toast(`注册成功，已自动登录：${session.username}`, 'ok');
  } catch (err) {
    showError('reg-err', err.message);
  } finally {
    button.disabled = false;
  }
}

async function submitPasswordChange() {
  hideError('pass-err');
  const oldPassword = $('#old-pass').value;
  const next = $('#new-pass-1').value;
  const confirm = $('#new-pass-2').value;
  const button = $('#confirm-pass');

  button.disabled = true;
  try {
    await authService.changePassword(oldPassword, next, confirm);
    ['old-pass', 'new-pass-1', 'new-pass-2'].forEach((id) => ($(`#${id}`).value = ''));
    close('pass-modal');
    toast('密码修改成功，请牢记新密码', 'ok');
  } catch (err) {
    showError('pass-err', err.message);
  } finally {
    button.disabled = false;
  }
}

export function initAuthUI() {
  $('#btn-login-open').addEventListener('click', () => openAuth('login'));
  $('#btn-reg-open').addEventListener('click', () => openAuth('reg'));
  $('#tab-login').addEventListener('click', () => setTab('login'));
  $('#tab-reg').addEventListener('click', () => setTab('reg'));

  $('#btn-login').addEventListener('click', submitLogin);
  $('#btn-reg').addEventListener('click', submitRegister);

  $('#login-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLogin();
  });
  $('#reg-pass2').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitRegister();
  });

  $('#btn-logout').addEventListener('click', () => authService.logout());
  $('#btn-pass-open').addEventListener('click', () => {
    ['old-pass', 'new-pass-1', 'new-pass-2'].forEach((id) => ($(`#${id}`).value = ''));
    hideError('pass-err');
    open('pass-modal');
  });
  $('#cancel-pass').addEventListener('click', () => close('pass-modal'));
  $('#confirm-pass').addEventListener('click', submitPasswordChange);
}