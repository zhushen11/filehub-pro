/* ============================================================
   ui/settingsUI.js · 外观设置
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state, on, emit } from '../core/store.js';
import { PRESET_BGS } from '../config.js';
import * as settingsService from '../services/settingsService.js';
import * as avatarService from '../services/avatarService.js';
import { isSuper, isAdmin, roleShort } from '../services/permission.js';
import { toast } from './toast.js';
import * as logService from '../services/logService.js';

export function renderSettings() {
  renderAccount();
  const box = $('#preset-bgs');
  if (!box) return;
  const current = settingsService.effectiveBg();

  box.innerHTML = PRESET_BGS.map(
    (preset) => `<div class="preset-bg${current === preset.css ? ' sel' : ''}"
        data-preset="${escapeHtml(preset.css)}" title="${escapeHtml(preset.name)}"
        style="background:${preset.css}">
        <div class="absolute bottom-0 inset-x-0 text-[10px] text-white/80 bg-black/30 px-2 py-1 backdrop-blur">${escapeHtml(preset.name)}</div>
      </div>`
  ).join('');

  $('#btn-bg-global').classList.toggle('hidden', !isSuper(state.session));
  renderAvatarPreview();
}

/** 账户卡片：昵称、角色与头像 */
function renderAccount() {
  const s = state.session;
  const nameEl = $('#settings-username');
  const roleEl = $('#settings-role');
  const textEl = $('#settings-avatar-text');
  const imgEl = $('#settings-avatar-img');
  if (!s?.uid) return;
  if (nameEl) nameEl.textContent = s.username || '';
  if (roleEl) {
    roleEl.textContent = roleShort(s.role);
    roleEl.className = `text-xs mt-0.5 ${
      isSuper(s) ? 'text-amber-300' : isAdmin(s) ? 'text-indigo-300' : 'text-slate-400'
    }`;
  }
  if (textEl) textEl.textContent = (s.username || '?').slice(0, 1).toUpperCase();
  if (imgEl) {
    const url = avatarService.getAvatarUrl(s.uid);
    if (!url) { imgEl.classList.add('hidden'); return; }
    imgEl.onerror = () => imgEl.classList.add('hidden');
    imgEl.onload = () => imgEl.classList.remove('hidden');
    imgEl.src = url;
  }
}

/** 头像预览：有头像显示图片，失败/未设置回退首字 */
function renderAvatarPreview() {
  const s = state.session;
  const img = $('#avatar-img');
  const fb = $('#avatar-fallback');
  if (!img || !fb) return;
  if (!s?.uid) {
    img.classList.add('hidden');
    fb.textContent = '?';
    return;
  }
  fb.textContent = (s.username || '?').slice(0, 1).toUpperCase();
  img.onerror = () => img.classList.add('hidden');
  img.onload = () => img.classList.remove('hidden');
  img.src = avatarService.getAvatarUrl(s.uid);
}

async function handleAvatarFile(file) {
  if (!file) return;
  try {
    const dataUrl = await avatarService.uploadFromFile(file);
    const img = $('#avatar-img');
    if (img) { img.src = dataUrl; img.classList.remove('hidden'); }
    toast('头像已更新', 'ok');
    emit('avatar:changed', state.session);
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function clearAvatar() {
  try {
    await avatarService.removeCurrent();
    const img = $('#avatar-img');
    if (img) img.classList.add('hidden');
    emit('avatar:changed', state.session);
    toast('已恢复默认头像', 'ok');
  } catch (err) {
    toast(err.message, 'err');
  }
}

function applyPersonal(value, hint) {
  try {
    settingsService.setUserBg(value);
    settingsService.applyBackground();
    renderSettings();
    if (hint) toast(hint, 'ok');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function handleBgFile(file) {
  if (!file) return;
  try {
    const result = await settingsService.readBackgroundImage(file);
    applyPersonal(result.dataUrl, result.compressed ? `背景已优化为 ${result.width}×${result.height} 并应用` : '背景已应用');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function setAsGlobal() {
  const value = settingsService.effectiveBg();
  try {
    await settingsService.setGlobalBg(value);
    toast('已设为全局背景，所有访客可见', 'ok');
    logService.add('更新了全局背景', 'ok');
    renderSettings();
  } catch (err) {
    toast(err.message, 'err');
  }
}

export function initSettingsUI() {
  const drop = $('#bg-drop');
  const input = $('#bg-input');

  $('#btn-bg-select').addEventListener('click', (event) => {
    event.stopPropagation();
    input.click();
  });
  drop.addEventListener('click', () => input.click());

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((name) => {
    drop.addEventListener(name, (event) => event.preventDefault());
  });
  drop.addEventListener('dragover', () => drop.classList.add('over'));
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (event) => {
    drop.classList.remove('over');
    handleBgFile(event.dataTransfer.files[0]);
  });
  input.addEventListener('change', () => {
    handleBgFile(input.files[0]);
    input.value = '';
  });

  $('#preset-bgs').addEventListener('click', (event) => {
    const preset = event.target.closest('[data-preset]');
    if (preset) applyPersonal(preset.dataset.preset, '主题已切换');
  });

  $('#btn-bg-clear').addEventListener('click', () => {
    settingsService.clearUserBg();
    settingsService.applyBackground();
    renderSettings();
    toast('已恢复默认背景', 'ok');
  });

  $('#btn-bg-global').addEventListener('click', setAsGlobal);

  const avatarInput = $('#avatar-input');
  const avatarSelect = $('#btn-avatar-select');
  if (avatarSelect && avatarInput) {
    avatarSelect.addEventListener('click', () => avatarInput.click());
    avatarInput.addEventListener('change', () => {
      handleAvatarFile(avatarInput.files[0]);
      avatarInput.value = '';
    });
  }
  const avatarClear = $('#btn-avatar-clear');
  if (avatarClear) avatarClear.addEventListener('click', clearAvatar);

  on('settings:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
  on('session:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
}