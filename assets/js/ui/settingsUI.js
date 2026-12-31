/* ============================================================
   ui/settingsUI.js · 外观设置
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state, on, emit } from '../core/store.js';
import { PRESET_BGS, AUTH } from '../config.js';
import * as settingsService from '../services/settingsService.js';
import * as avatarService from '../services/avatarService.js';
import * as authService from '../services/authService.js';
import * as profileRepo from '../data/profileRepo.js';
import { isSuper, isAdmin, roleShort } from '../services/permission.js';
import { toast } from './toast.js';
import * as modal from './modal.js';
import { showError, hideError } from './modal.js';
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
  if (!s?.uid) {
    if (imgEl) { imgEl.classList.add('hidden'); imgEl.removeAttribute('src'); }
    if (textEl) { textEl.textContent = '?'; textEl.classList.remove('hidden'); }
    return;
  }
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
    if (!url) { imgEl.classList.add('hidden'); imgEl.removeAttribute('src'); textEl && textEl.classList.remove('hidden'); return; }
    imgEl.onerror = () => { imgEl.classList.add('hidden'); textEl && textEl.classList.remove('hidden'); };
    imgEl.onload = () => { imgEl.classList.remove('hidden'); textEl && textEl.classList.add('hidden'); };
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
    img.removeAttribute('src');
    fb.classList.remove('hidden');
    fb.textContent = '?';
    return;
  }
  fb.textContent = (s.username || '?').slice(0, 1).toUpperCase();
  const url = avatarService.getAvatarUrl(s.uid);
  if (!url) { img.classList.add('hidden'); img.removeAttribute('src'); fb.classList.remove('hidden'); return; }
  img.onerror = () => { img.classList.add('hidden'); fb.classList.remove('hidden'); };
  img.onload = () => { img.classList.remove('hidden'); fb.classList.add('hidden'); };
  img.src = url;
}

/* ---------- 头像裁剪 ---------- */
const crop = { img: null, view: 280, scale: 1, ox: 0, oy: 0, minScale: 1, maxScale: 3, dragging: false };

function cropClamp() {
  const w = crop.img.width * crop.scale;
  const h = crop.img.height * crop.scale;
  crop.ox = w <= crop.view ? (crop.view - w) / 2 : Math.min(0, Math.max(crop.view - w, crop.ox));
  crop.oy = h <= crop.view ? (crop.view - h) / 2 : Math.min(0, Math.max(crop.view - h, crop.oy));
}

function applyCrop() {
  const img = $('#crop-img');
  if (!img || !crop.img) return;
  img.style.width = crop.img.width * crop.scale + 'px';
  img.style.height = crop.img.height * crop.scale + 'px';
  img.style.left = crop.ox + 'px';
  img.style.top = crop.oy + 'px';
  const zoom = $('#crop-zoom');
  if (zoom) zoom.value = crop.scale;
  const val = $('#crop-zoom-val');
  if (val) val.textContent = crop.scale.toFixed(1) + '×';
}

function openCropModal(file) {
  avatarService.readImage(file).then((img) => {
    crop.img = img;
    modal.open('avatar-crop-modal');
    const stage = $('#crop-stage');
    crop.view = stage ? stage.clientWidth || 280 : 280;
    // 范围：contain（全图可见、可缩小）～ cover×3（放大看局部）；初始铺满不留白
    const contain = crop.view / Math.max(img.width, img.height);
    const cover = crop.view / Math.min(img.width, img.height);
    crop.minScale = contain;
    crop.maxScale = cover * 3;
    crop.scale = cover;
    crop.ox = (crop.view - img.width * crop.scale) / 2;
    crop.oy = (crop.view - img.height * crop.scale) / 2;
    const zoom = $('#crop-zoom');
    if (zoom) { zoom.min = crop.minScale; zoom.max = crop.maxScale; }
    const cropImg = $('#crop-img');
    cropImg.src = img.src;
    applyCrop();
  }).catch((err) => toast(err.message, 'err'));
}

function closeCropModal() {
  modal.close('avatar-crop-modal');
  crop.img = null;
}

function bindCropEvents() {
  const stage = $('#crop-stage');
  const img = $('#crop-img');
  const zoom = $('#crop-zoom');
  if (!stage || !img) return;

  // 拖动定位
  let startX = 0, startY = 0, startOx = 0, startOy = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (!crop.img) return;
    crop.dragging = true;
    startX = e.clientX; startY = e.clientY;
    startOx = crop.ox; startOy = crop.oy;
    stage.setPointerCapture?.(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!crop.dragging) return;
    crop.ox = startOx + (e.clientX - startX);
    crop.oy = startOy + (e.clientY - startY);
    cropClamp();
    applyCrop();
  });
  const endDrag = () => { crop.dragging = false; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // 以图片中心为锚点缩放到指定倍率
  const applyScale = (next) => {
    if (!crop.img) return;
    next = Math.min(crop.maxScale, Math.max(crop.minScale, next));
    const cx = crop.ox + crop.img.width * crop.scale / 2;
    const cy = crop.oy + crop.img.height * crop.scale / 2;
    crop.scale = next;
    crop.ox = cx - crop.img.width * next / 2;
    crop.oy = cy - crop.img.height * next / 2;
    cropClamp();
    applyCrop();
  };

  // 缩放（滑块 + ＋/− 按钮，input/change 双兼容移动端）
  if (zoom) {
    const onZoom = () => applyScale(parseFloat(zoom.value) || crop.minScale);
    zoom.addEventListener('input', onZoom);
    zoom.addEventListener('change', onZoom);
  }
  const zoomIn = $('#crop-zoom-in');
  const zoomOut = $('#crop-zoom-out');
  if (zoomIn) zoomIn.addEventListener('click', () => applyScale(crop.scale + 0.1));
  if (zoomOut) zoomOut.addEventListener('click', () => applyScale(crop.scale - 0.1));

  $('#crop-cancel').addEventListener('click', closeCropModal);
  $('#crop-ok').addEventListener('click', confirmCrop);
  const cropModal = $('#avatar-crop-modal');
  if (cropModal) cropModal.addEventListener('click', (e) => { if (e.target === cropModal) closeCropModal(); });
}

async function confirmCrop() {
  if (!crop.img) return;
  try {
    const { blob, dataUrl } = await avatarService.exportCropped(crop.img, {
      view: crop.view, scale: crop.scale, ox: crop.ox, oy: crop.oy
    });
    await avatarService.uploadBlob(blob, dataUrl);
    const img = $('#avatar-img');
    const fb = $('#avatar-fallback');
    if (img) { img.src = dataUrl; img.classList.remove('hidden'); }
    if (fb) fb.classList.add('hidden');
    closeCropModal();
    renderAccount();
    renderAvatarPreview();
    toast('头像已更新', 'ok');
    emit('avatar:changed', state.session);
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function clearAvatar() {
  try {
    await avatarService.removeCurrent();
    // 直接重置三处头像为首字，避免重新拉取已删除对象的缓存图
    [['#avatar-img', '#avatar-fallback'], ['#settings-avatar-img', '#settings-avatar-text']].forEach(([imgId, textId]) => {
      const im = $(imgId); const tx = $(textId);
      if (im) { im.classList.add('hidden'); im.removeAttribute('src'); }
      if (tx) tx.classList.remove('hidden');
    });
    emit('avatar:changed', state.session);
    toast('已恢复默认头像', 'ok');
  } catch (err) {
    toast(err.message, 'err');
  }
}

/* ---------- 查看账号密码（绑定邮箱验证码验证） ---------- */
const cred = { email: '' };

function showCredErr(msg) { showError('cred-err', msg); }

function internalEmail(email) {
  return !email || email.endsWith(`@${AUTH.accountDomain}`);
}

async function openCredModal() {
  const s = state.session;
  if (!s?.uid) return;
  $('#cred-code').value = '';
  $('#cred-result').classList.add('hidden');
  hideError('cred-err');

  let row = null;
  try { row = await profileRepo.readOwnCredential(s.uid); } catch { row = null; }
  const real = row?.email && !internalEmail(row.email) ? row.email : (!internalEmail(s.email) ? s.email : '');
  cred.email = real || '';

  $('#cred-email-text').textContent = cred.email || '未绑定可验证邮箱';
  $('#btn-cred-send').disabled = !cred.email;
  $('#confirm-cred').disabled = false;
  modal.open('cred-modal');
}

async function sendCredCode() {
  if (!cred.email) { showCredErr('当前账号未绑定可验证邮箱，无法查看'); return; }
  const btn = $('#btn-cred-send');
  btn.disabled = true;
  try {
    await authService.sendEmailCode(cred.email);
    toast('验证码已发到绑定邮箱，留意垃圾邮件', 'ok');
    let left = 40;
    btn.textContent = `${left}s`;
    const timer = setInterval(() => {
      left -= 1;
      if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '获取验证码'; }
      else btn.textContent = `${left}s`;
    }, 1000);
  } catch (err) {
    btn.disabled = false;
    showCredErr(err.message);
  }
}

async function verifyCred() {
  if (!cred.email) { showCredErr('当前账号未绑定可验证邮箱'); return; }
  const code = $('#cred-code').value.trim();
  const btn = $('#confirm-cred');
  btn.disabled = true;
  hideError('cred-err');
  try {
    await authService.verifyOwnEmail(cred.email, code);
    const row = await profileRepo.readOwnCredential(state.session.uid);
    $('#cred-result').classList.remove('hidden');
    $('#cred-account').textContent = state.session.username || '';
    if (row?.password_plain) {
      $('#cred-password').textContent = row.password_plain;
    } else {
      $('#cred-password').textContent = '未保存';
      toast('该账号未保存可查看密码，请先修改一次密码', 'err');
    }
  } catch (err) {
    showCredErr(err.message);
  } finally {
    btn.disabled = false;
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
      openCropModal(avatarInput.files[0]);
      avatarInput.value = '';
    });
  }
  bindCropEvents();
  const avatarClear = $('#btn-avatar-clear');
  if (avatarClear) avatarClear.addEventListener('click', clearAvatar);

  $('#btn-view-cred').addEventListener('click', openCredModal);
  $('#btn-cred-send').addEventListener('click', sendCredCode);
  $('#confirm-cred').addEventListener('click', verifyCred);
  $('#cancel-cred').addEventListener('click', () => modal.close('cred-modal'));

  on('settings:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
  on('session:changed', () => {
    settingsService.applyBackground();
    renderSettings();
  });
}