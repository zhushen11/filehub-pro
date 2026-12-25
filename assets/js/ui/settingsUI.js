/* ============================================================
   ui/settingsUI.js · 外观设置
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state, on } from '../core/store.js';
import { PRESET_BGS } from '../config.js';
import * as settingsService from '../services/settingsService.js';
import { isSuper } from '../services/permission.js';
import { toast } from './toast.js';
import * as logService from '../services/logService.js';

export function renderSettings() {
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

  on('settings:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
  on('session:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
}