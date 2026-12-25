/* ============================================================
   ui/authUI.js · 登录（四种方式）/ 注册 / 修改密码
   ------------------------------------------------------------
   四种方式共用同一套会话，只是入口不同：
   - 账号密码：本站 users 表（兼容旧数据，立即可用）
   - 手机号 / 邮箱：Supabase Auth 验证码
   - GitHub：Supabase Auth OAuth，跳转回来后由 app 启动流程收尾
   这里只管表单交互与提示，"登录后跳哪"由 app.js 订阅 auth:* 处理。
   ============================================================ */

import { $, $$, escapeHtml } from '../utils.js';
import { open, close, showError, hideError } from './modal.js';
import { toast } from './toast.js';
import * as authService from '../services/authService.js';
import { AUTH } from '../config.js';

let activeMethod = 'password';
const cooldowns = { phone: 0, email: 0 };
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

/* ---------------- 登录方式切换 ---------------- */
function setMethod(method) {
  activeMethod = AUTH[method] === false ? 'password' : method;

  $$('.auth-method').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.method === activeMethod);
    btn.classList.toggle('hidden', AUTH[btn.dataset.method] === false);
  });
  ['password', 'phone', 'email', 'github'].forEach((name) => {
    $(`#pane-${name}`)?.classList.toggle('hidden', name !== activeMethod);
  });
  ['login-err', 'phone-err', 'email-err', 'github-err'].forEach(hideError);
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

/* ---------------- 账号密码 ---------------- */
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

/* ---------------- 手机号 + 密码 ---------------- */
async function loginByPhone() {
  hideError('phone-err');
  const button = $('#btn-phone-login');
  button.disabled = true;
  try {
    const session = await authService.loginByPhone($('#phone-input').value, $('#phone-pass').value);
    $('#phone-pass').value = '';
    close('auth-modal');
    toast(`登录成功，${escapeHtml(session.username)}`, 'ok');
  } catch (err) {
    showError('phone-err', err.message);
  } finally {
    button.disabled = false;
  }
}

/* 手机号注册：切到注册页并把手机号填进账号框 */
function gotoPhoneRegister() {
  const phone = authService.normalizePhoneAccount($('#phone-input').value);
  setTab('reg');
  if (phone) $('#reg-user').value = phone;
  $('#reg-pass').focus();
  toast('设置密码即可用手机号注册', 'info');
}

/* ---------------- 邮箱验证码 ---------------- */
async function sendEmailCode() {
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

/* ---------------- GitHub ---------------- */
async function loginByGithub() {
  hideError('github-err');
  const button = $('#btn-github');
  button.disabled = true;
  button.innerHTML = '<i class="fa fa-spinner fa-spin mr-2"></i>正在跳转 GitHub…';
  try {
    await authService.loginWithGithub();
  } catch (err) {
    button.disabled = false;
    button.innerHTML = '<i class="fa fa-github mr-2"></i>使用 GitHub 登录';
    showError('github-err', err.message);
  }
}

/* ---------------- 注册（账号密码） ---------------- */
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

  $('#btn-phone-login').addEventListener('click', loginByPhone);
  $('#btn-phone-reg').addEventListener('click', gotoPhoneRegister);
  $('#btn-email-send').addEventListener('click', sendEmailCode);
  $('#btn-email-login').addEventListener('click', loginByEmail);
  $('#btn-github').addEventListener('click', loginByGithub);

  $('#login-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLogin();
  });
  /* 手机号输入：只留数字和 +，避免带空格粘贴时被长度截断 */
  $('#phone-input').addEventListener('input', (e) => {
    const cleaned = e.target.value.replace(/[^\d+]/g, '').slice(0, 14);
    if (cleaned !== e.target.value) e.target.value = cleaned;
  });

  $('#phone-pass').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loginByPhone();
  });
  $('#email-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loginByEmail();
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

  /* 默认选中账号密码 */
  setMethod('password');
}