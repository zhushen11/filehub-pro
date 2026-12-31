/* ============================================================
   ui/authUI.js · 登录（账号密码 / 邮箱验证码）/ 邮箱验证码注册
   ------------------------------------------------------------
   登录保留账号密码（老账号）和邮箱验证码；注册强制 QQ 邮箱验证码。
   这里只管表单交互与提示，"登录后跳哪"由 app.js 订阅 auth:* 处理。
   ============================================================ */

import { $, $$, escapeHtml } from '../utils.js';
import { open, close, showError, hideError } from './modal.js';
import { toast } from './toast.js';
import * as authService from '../services/authService.js';
import { AUTH } from '../config.js';

let activeMethod = 'password';
const cooldowns = { email: 0 };
const cooldownTimers = {};

/* ---------------- 顶部分页：登录 / 注册 ---------------- */
function setTab(tab) {
  const loginTab = tab === 'login';
  $('#form-login').classList.toggle('hidden', !loginTab);
  $('#form-reg').classList.toggle('hidden', loginTab);

  const base = 'flex-1 py-2 rounded-lg font-medium text-sm transition ';
  $('#tab-login').className = base + (loginTab ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-white/5');
  $('#tab-reg').className = base + (!loginTab ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:bg-white/5');
}

/* ---------------- 登录方式切换（账号密码 / 邮箱） ---------------- */
function setMethod(method) {
  activeMethod = method === 'email' ? 'email' : 'password';

  $$('.auth-method').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.method === activeMethod);
  });
  ['password', 'email'].forEach((name) => {
    $(`#pane-${name}`)?.classList.toggle('hidden', name !== activeMethod);
  });
  ['login-err', 'email-err'].forEach(hideError);
}

function openAuth(tab) {
  open('auth-modal');
  setTab(tab || 'login');
  setMethod(activeMethod);
  ['login-err', 'reg-err'].forEach(hideError);
}

/* ---------------- 验证码倒计时 ---------------- */
function startCooldown(kind, button) {
  const seconds = Math.round(AUTH.otpCooldownMs / 1000);
  cooldowns[kind] = Date.now() + AUTH.otpCooldownMs;
  button.disabled = true;
  const tick = () => {
    const left = Math.ceil((cooldowns[kind] - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(cooldownTimers[kind]);
      button.disabled = false;
      button.textContent = '重新获取';
      return;
    }
    button.textContent = `${left}s`;
  };
  button.textContent = `${seconds}s`;
  clearInterval(cooldownTimers[kind]);
  cooldownTimers[kind] = setInterval(tick, 500);
}

/* ---------------- 账号密码登录 ---------------- */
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

/* ---------------- 邮箱验证码：登录发码 ---------------- */
async function sendLoginEmailCode() {
  hideError('email-err');
  const button = $('#btn-email-send');
  const email = $('#email-input').value.trim();
  if (!email) return showError('email-err', '请先填写邮箱');

  button.disabled = true;
  try {
    await authService.sendEmailCode(email);
    startCooldown('email', button);
    toast('验证码已发到邮箱，QQ 邮箱留意垃圾邮件', 'ok');
  } catch (err) {
    button.disabled = false;
    showError('email-err', err.message);
  }
}

async function loginByEmail() {
  hideError('email-err');
  const button = $('#btn-email-login');
  button.disabled = true;
  try {
    const session = await authService.loginWithEmailCode($('#email-input').value.trim(), $('#email-code').value);
    $('#email-code').value = '';
    close('auth-modal');
    toast(`登录成功，${escapeHtml(session.username)}`, 'ok');
  } catch (err) {
    showError('email-err', err.message);
  } finally {
    button.disabled = false;
  }
}

/* ---------------- 注册：QQ 邮箱验证码发码 ---------------- */
async function sendRegEmailCode() {
  hideError('reg-err');
  const button = $('#btn-reg-email-send');
  const email = $('#reg-email').value.trim();
  if (!email) return showError('reg-err', '请先填写 QQ 邮箱');

  button.disabled = true;
  try {
    await authService.sendEmailCode(email, true);
    startCooldown('email', button);
    toast('验证码已发到 QQ 邮箱，留意垃圾邮件', 'ok');
  } catch (err) {
    button.disabled = false;
    showError('reg-err', err.message);
  }
}

/* ---------------- 注册：邮箱验证码 + 昵称 ---------------- */
async function submitRegister() {
  hideError('reg-err');
  const nickname = $('#reg-user').value.trim();
  const email = $('#reg-email').value.trim();
  const code = $('#reg-code').value;
  const button = $('#btn-reg');

  button.disabled = true;
  try {
    const session = await authService.registerWithEmailCode(email, code, nickname);
    $('#reg-code').value = '';
    close('auth-modal');
    toast(`注册成功，已自动登录：${session.username}`, 'ok');
  } catch (err) {
    showError('reg-err', err.message);
  } finally {
    button.disabled = false;
  }
}

/* ---------------- 修改密码 ---------------- */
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

  $$('.auth-method').forEach((btn) => btn.addEventListener('click', () => setMethod(btn.dataset.method)));

  $('#btn-login').addEventListener('click', submitLogin);
  $('#btn-reg').addEventListener('click', submitRegister);

  $('#btn-email-send').addEventListener('click', sendLoginEmailCode);
  $('#btn-email-login').addEventListener('click', loginByEmail);
  $('#btn-reg-email-send').addEventListener('click', sendRegEmailCode);

  $('#login-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLogin();
  });
  $('#email-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loginByEmail();
  });
  $('#reg-code').addEventListener('keydown', (e) => {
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

  /* 默认选中账号密码 */
  setMethod('password');
}
