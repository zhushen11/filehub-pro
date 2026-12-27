/* ============================================================
   ui/filesUI.js · 文件广场（列表 / 预览 / 下载 / 删除）
   ------------------------------------------------------------
   所有事件都用"事件委托 + data-* 属性"，不再把 id 拼进 onclick 字符串，
   从根上消除"文件名带引号导致脚本注入"的问题。
   ============================================================ */

import { $, $$, escapeHtml, formatSize, debounce } from '../utils.js';
import { state, on, setViewMode } from '../core/store.js';
import { TYPE_ICON, TYPE_COLOR, TYPE_LABEL, LIMITS } from '../config.js';
import { canDeleteFile, canFeatureFile } from '../services/permission.js';
import * as fileService from '../services/fileService.js';
import * as settingsService from '../services/settingsService.js';
import { open, close } from './modal.js';
import { toast } from './toast.js';
import * as logService from '../services/logService.js';

const GRID_CLASS = 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';

function currentQuery() {
  return {
    keyword: $('#search-files').value,
    type: $('#filter-type').value,
    sort: $('#sort-type').value
  };
}

function mediaHtml(file) {
  if (file.type === 'image') {
    const thumb = fileService.thumbnailUrl(file);
    return `<div class="w-full h-40 relative bg-gradient-to-br from-slate-800 to-slate-900" data-action="preview">
      <i class="fa fa-picture-o text-4xl text-white/25 absolute inset-0 flex items-center justify-center"></i>
      <img src="${escapeHtml(thumb)}" alt="" loading="lazy"
           class="w-full h-40 object-cover absolute inset-0" data-thumb>
    </div>`;
  }
  if (file.type === 'video') {
    return `<div class="w-full h-40 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center" data-action="preview">
      <i class="fa fa-play-circle text-6xl text-white/70 hover:scale-110 hover:text-white transition"></i>
    </div>`;
  }
  return `<div class="w-full h-40 bg-gradient-to-br from-slate-800/80 to-slate-900 flex items-center justify-center" data-action="preview">
    <i class="fa ${TYPE_ICON[file.type] || TYPE_ICON.other} text-5xl ${TYPE_COLOR[file.type] || TYPE_COLOR.other}"></i>
  </div>`;
}

function cardHtml(file) {
  const deletable = canDeleteFile(file, state.session, state.users);
  const deleteBtn = deletable
    ? `<button data-action="delete" title="删除"
         class="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 transition">
         <i class="fa fa-trash-o"></i></button>`
    : '';

  const featured = settingsService.isFeatured(file.id);
  /* 只有管理员看得到"展示"开关；游客看到的是只读徽标 */
  const featureBtn = canFeatureFile(state.session)
    ? `<button data-action="feature" title="${featured ? '取消对外展示' : '设为对外展示（游客可见）'}"
         class="text-xs px-2.5 py-1.5 rounded-lg transition ${featured
           ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
           : 'bg-white/10 text-slate-300 hover:bg-white/20'}">
         <i class="fa ${featured ? 'fa-star' : 'fa-star-o'}"></i></button>`
    : '';
  const badge = featured
    ? '<span class="absolute top-2 left-2 z-10 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/85 text-slate-900 font-medium"><i class="fa fa-star mr-1"></i>公开中</span>'
    : '';

  return `<div class="file-card fade-in relative" data-id="${escapeHtml(file.id)}">
    ${badge}
    ${mediaHtml(file)}
    <div class="p-3.5">
      <div class="font-medium text-sm text-slate-100 truncate" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
      <div class="text-xs text-slate-500 mt-1 flex items-center justify-between">
        <span>${formatSize(file.size)} · ${escapeHtml(file.time)}</span>
        <span class="tag bg-white/10 text-slate-400">${TYPE_LABEL[file.type] || '其他'}</span>
      </div>
      <div class="text-xs text-slate-600 mt-0.5">上传者：${escapeHtml(file.uploader || '游客')}</div>
      <div class="flex gap-2 mt-3">
        <button data-action="preview" class="flex-1 text-xs py-1.5 rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 transition"><i class="fa fa-eye"></i> 预览</button>
        <button data-action="download" class="flex-1 text-xs py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition"><i class="fa fa-download"></i> 下载</button>
        ${featureBtn}
        ${deleteBtn}
      </div>
    </div>
  </div>`;
}

export function updateStats() {
  const { count, totalSize } = fileService.stats();
  $('#stat-count').textContent = count;
  $('#stat-size').textContent = formatSize(totalSize);
}

export function renderFiles() {
  const list = fileService.queryFiles(currentQuery());
  const grid = $('#file-grid');
  const guest = fileService.isGuest();

  $('#guest-notice')?.classList.toggle('hidden', !guest);

  const empty = $('#file-empty');
  empty.classList.toggle('hidden', list.length > 0);
  if (!list.length) {
    empty.innerHTML = guest
      ? '<i class="fa fa-lock text-5xl mb-4 opacity-50"></i><p>这里还没有对外公开的内容</p><p class="text-xs mt-2">登录后可以看到全部文件</p>'
      : '<i class="fa fa-inbox text-5xl mb-4 opacity-50"></i><p>暂无文件</p>';
  }
  grid.className = state.ui.viewMode === 'grid' ? GRID_CLASS : 'flex flex-col gap-3';
  grid.innerHTML = list.map(cardHtml).join('');

  // 缩略图失败（例如项目未开启图片变换）时退回占位图标
  $$('#file-grid img[data-thumb]').forEach((img) => {
    img.addEventListener('error', () => img.remove(), { once: true });
  });
}

/* ---------- 预览 ---------- */
function docPreview(file) {
  return `<div class="bg-slate-800 border border-white/10 rounded-2xl p-10 text-center max-w-md shadow-2xl">
    <i class="fa ${TYPE_ICON[file.type] || TYPE_ICON.other} text-5xl text-slate-500 mb-4"></i>
    <div class="font-medium text-white break-all">${escapeHtml(file.name)}</div>
    <div class="text-sm text-slate-400 mt-1">${formatSize(file.size)} · ${escapeHtml(TYPE_LABEL[file.type] || '其他')}文件</div>
    <div class="text-xs text-slate-500 mt-2">该类型暂不支持在线预览，可下载后查看</div>
  </div>`;
}

async function openPreview(file) {
  open('preview-modal');
  const box = $('#preview-content');
  box.innerHTML = '<div class="px-10 py-16 text-slate-400"><i class="fa fa-spinner fa-spin mr-2"></i>正在加载文件…</div>';

  const url = fileService.previewUrl(file);
  try {
    if (file.type === 'image') {
      box.innerHTML = `<div class="flex flex-col items-center gap-3">
        <img src="${escapeHtml(url)}" alt="${escapeHtml(file.name)}"
             class="max-w-[92vw] max-h-[80vh] object-contain rounded-xl shadow-2xl">
        <div class="text-xs text-slate-400">${escapeHtml(file.name)} · ${formatSize(file.size)}</div>
      </div>`;
      const img = box.querySelector('img');
      img?.addEventListener('error', () => {
        box.innerHTML = docPreview(file);
      });
      img?.addEventListener('load', () => {
        const info = box.querySelector('.text-xs');
        if (info) info.textContent = `${file.name} · ${img.naturalWidth} × ${img.naturalHeight} · ${formatSize(file.size)}`;
      });
      return;
    }
    if (file.type === 'video') {
      box.innerHTML = `<video src="${escapeHtml(url)}" controls autoplay class="max-w-[92vw] max-h-[90vh] rounded-xl shadow-2xl"></video>`;
      return;
    }
    if (file.type === 'text') {
      const text = await fileService.fetchTextPreview(file);
      if (text !== null) {
        const clipped = text.slice(0, LIMITS.textPreviewChars);
        const note = text.length > LIMITS.textPreviewChars
          ? '<div class="text-amber-400 mt-4">……（内容过长已截断）</div>'
          : '';
        box.innerHTML = `<div class="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-2xl max-h-[80vh] overflow-auto">
          <div class="text-white font-mono text-sm whitespace-pre-wrap">${escapeHtml(clipped)}</div>${note}</div>`;
        return;
      }
    }
    box.innerHTML = docPreview(file);
  } catch (err) {
    box.innerHTML = docPreview(file);
    console.warn('[filesUI] 预览失败:', err.message);
  }
}

function closePreview() {
  close('preview-modal');
  $('#preview-content').innerHTML = '';
}

/* ---------- 动作 ---------- */
async function handleDownload(file) {
  try {
    const mode = await fileService.downloadFile(file);
    await logService.add(`下载了「${file.name}」（${formatSize(file.size)}）`, 'info');
    if (mode === 'external') toast('文件较大，已在新窗口打开，可另存为', 'info');
  } catch (err) {
    toast('下载失败：' + err.message, 'err');
  }
}

async function handleFeature(file) {
  const on = !settingsService.isFeatured(file.id);
  try {
    await settingsService.setFeatured(file.id, on);
    await logService.add(`${on ? '公开' : '取消公开'}了「${file.name}」`, on ? 'ok' : 'info');
    toast(on ? '已设为对外展示，游客可见' : '已取消对外展示，游客不可见', 'ok');
    renderFiles();
  } catch (err) {
    toast('操作失败：' + err.message, 'err');
  }
}

async function handleDelete(file) {
  if (!confirm(`确定删除文件「${file.name}」吗？此操作不可恢复。`)) return;
  try {
    await fileService.deleteFile(file);
    await logService.add(`删除了「${file.name}」`, 'warn');
    toast('已删除', 'ok');
    updateStats();
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
    renderFiles();
  }
}

function bindGrid() {
  const grid = $('#file-grid');
  grid.addEventListener('click', async (event) => {
    const actionEl = event.target.closest('[data-action]');
    const card = event.target.closest('[data-id]');
    if (!card) return;
    const file = fileService.findById(card.dataset.id);
    if (!file) return;

    const action = actionEl?.dataset.action;
    if (!action) return;
    event.stopPropagation();

    if (action === 'preview') openPreview(file);
    else if (action === 'download') handleDownload(file);
    else if (action === 'feature') handleFeature(file);
    else if (action === 'delete') handleDelete(file);
  });
}

function bindToolbar() {
  const rerender = debounce(renderFiles, 200);
  $('#search-files').addEventListener('input', rerender);
  $('#filter-type').addEventListener('change', renderFiles);
  $('#sort-type').addEventListener('change', renderFiles);

  $('#btn-view-toggle').addEventListener('click', () => {
    const next = state.ui.viewMode === 'grid' ? 'list' : 'grid';
    $('#view-toggle-icon').className = next === 'grid' ? 'fa fa-th-large' : 'fa fa-list';
    setViewMode(next);
  });
}

export function initFilesUI() {
  bindGrid();
  bindToolbar();

  $('#close-preview').addEventListener('click', closePreview);
  $('#preview-modal').addEventListener('click', (event) => {
    if (event.target === $('#preview-modal')) closePreview();
  });

  $('#guest-login')?.addEventListener('click', () => {
    document.getElementById('btn-login-open')?.click();
  });

  on('files:changed', renderFiles);
  on('users:changed', renderFiles); // 权限依赖用户角色，角色变了要重画按钮
  on('session:changed', () => { renderFiles(); updateStats(); });
  on('settings:changed', () => { renderFiles(); updateStats(); });
  on('viewmode:changed', renderFiles);
}