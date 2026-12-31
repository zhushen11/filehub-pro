/* ============================================================
   ui/authUI.js · 登录（仅账号密码）/ QQ 邮箱验证码注册（含设置密码）
   ------------------------------------------------------------
   登录只保留账号密码；注册强制 QQ 邮箱验证码 + 昵称 + 密码。
   这里只管表单交互与提示，"登录后跳哪"由 app.js 订阅 auth:* 处理。
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { open, close, showError, hideError } from './modal.js';
import { toast } from './toast.js';
import * as authService from '../services/authService.js';
import { AUTH } from '../config.js';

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

function openAuth(tab) {
  open('auth-modal');
  setTab(tab || 'login');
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

/* ---------------- 注册：QQ 邮箱验证码发码 ---------------- */
async function sendRegEmailCode() {
  hideError('reg-err');
  const button = $('#btn-reg-email-send');
  const email = $('#reg-email').value.trim();
  if (!email) return showError('reg-err', '请先填写 QQ 邮箱');

  button.disabled = true;
  try {
    await authService.checkRegisterEmail(email);
    await authService.sendEmailCode(email, true);
    startCooldown('email', button);
    toast('验证码已发到 QQ 邮箱，留意垃圾邮件', 'ok');
  } catch (err) {
    button.disabled = false;
    showError('reg-err', err.message);
  }
}

/* ---------------- 注册：邮箱验证码 + 昵称 + 密码 ---------------- */
async function submitRegister() {
  hideError('reg-err');
  const nickname = $('#reg-user').value.trim();
  const email = $('#reg-email').value.trim();
  const code = $('#reg-code').value;
  const pass = $('#reg-pass').value;
  const pass2 = $('#reg-pass2').value;
  const button = $('#btn-reg');

  if (!/^[A-Za-z0-9]{6,64}$/.test(pass)) {
    return showError('reg-err', '密码 6 位以上，只能用数字和字母');
  }
  if (pass !== pass2) {
    return showError('reg-err', '两次输入的密码不一致');
  }

  button.disabled = true;
  try {
    const session = await authService.registerWithEmailCode(email, code, nickname, pass);
    $('#reg-code').value = '';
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

/* ---------------- 找回密码：邮箱验证码验证后重置新密码 ---------------- */
function openResetModal() {
  ['forgot-email', 'forgot-code', 'forgot-pass-1', 'forgot-pass-2'].forEach((id) => ($(`#${id}`).value = ''));
  hideError('forgot-err');
  open('forgot-modal');
}

async function sendResetCode() {
  hideError('forgot-err');
  const button = $('#btn-forgot-send');
  const email = $('#forgot-email').value.trim();
  if (!email) return showError('forgot-err', '请先填写注册邮箱');
  button.disabled = true;
  try {
    await authService.sendEmailCode(email, true);
    startCooldown('email', button);
    toast('验证码已发到邮箱，留意垃圾邮件', 'ok');
  } catch (err) {
    button.disabled = false;
    showError('forgot-err', err.message);
  }
}

async function submitReset() {
  hideError('forgot-err');
  const email = $('#forgot-email').value.trim();
  const code = $('#forgot-code').value.trim();
  const next = $('#forgot-pass-1').value;
  const confirm = $('#forgot-pass-2').value;
  const button = $('#confirm-forgot');

  button.disabled = true;
  try {
    await authService.resetPasswordByEmail(email, code, next, confirm);
    close('forgot-modal');
    close('auth-modal');
    toast('密码已重置，请用新密码登录', 'ok');
  } catch (err) {
    showError('forgot-err', err.message);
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
  /* 兜底：验证码输入框可输入长度与后端码长对齐（防止旧 HTML 缓存残留 maxlength=6） */
  ['#reg-code', '#forgot-code'].forEach((sel) => { const el = $(sel); if (el) el.maxLength = AUTH.otpLength; });

  $('#btn-login-open').addEventListener('click', () => openAuth('login'));
  $('#btn-reg-open').addEventListener('click', () => openAuth('reg'));
  $('#tab-login').addEventListener('click', () => setTab('login'));
  $('#tab-reg').addEventListener('click', () => setTab('reg'));

  $('#btn-login').addEventListener('click', submitLogin);
  $('#btn-reg').addEventListener('click', submitRegister);
  $('#btn-reg-email-send').addEventListener('click', sendRegEmailCode);

  $('#btn-forgot').addEventListener('click', openResetModal);
  $('#btn-forgot-send').addEventListener('click', sendResetCode);
  $('#confirm-forgot').addEventListener('click', submitReset);
  $('#cancel-forgot').addEventListener('click', () => close('forgot-modal'));

  $('#login-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLogin();
  });
  $('#reg-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitRegister();
  });
  $('#reg-pass2').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitRegister();
  });
  $('#forgot-pass-2').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitReset();
  });

  $('#btn-pass-open').addEventListener('click', () => {
    ['old-pass', 'new-pass-1', 'new-pass-2'].forEach((id) => ($(`#${id}`).value = ''));
    hideError('pass-err');
    open('pass-modal');
  });
  $('#cancel-pass').addEventListener('click', () => close('pass-modal'));
  $('#confirm-pass').addEventListener('click', submitPasswordChange);

  $('#btn-logout').addEventListener('click', () => authService.logout());
}
