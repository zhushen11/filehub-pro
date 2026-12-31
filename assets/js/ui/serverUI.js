/* ============================================================
   ui/serverUI.js · 服务器文件夹（超管专属）
   ------------------------------------------------------------
   把每个存储桶当作一个“文件夹”，可在指定目录前缀下
   新建子文件夹 / 上传 / 查看 / 删除对象。仅超级管理员可用。

   文件夹中文名 ↔ 英文路径的映射存在桶根 .folder-map.json：
   { "avatar/": "头像" }；服务器路径用英文，界面显示中文。
   ============================================================ */

import { $, escapeHtml, formatSize } from '../utils.js';
import { db } from '../data/client.js';
import { SUPABASE as CFG } from '../config.js';
import { open, close } from './modal.js';
import { toast } from './toast.js';

const SUPABASE = CFG;
const MAP_FILE = '.folder-map.json';
const HIDDEN = ['.keep', MAP_FILE];
/* 系统目录的固定中文备注（不写进映射文件） */
const SYSTEM_DIRS = { [SUPABASE.avatarFolder + '/']: '用户头像' };

let items = [];
let dirMap = {};

function selectedBucket() {
  const sel = $('#server-bucket');
  const key = sel?.value || CFG.serverBuckets[0].key;
  const found = CFG.serverBuckets.find((b) => b.key === key) || CFG.serverBuckets[0];
  return found;
}

function prefix() {
  const raw = ($('#server-prefix')?.value || '').trim();
  return raw && !raw.endsWith('/') ? raw + '/' : raw;
}

/** 上一级目录前缀；已在根目录时返回空字符串 */
function parentPrefix() {
  const p = prefix();
  if (!p) return '';
  const parts = p.split('/').filter(Boolean);
  parts.pop();
  return parts.length ? parts.join('/') + '/' : '';
}

function bucketUrl(bucket, path, obj) {
  const base = `${SUPABASE.url}/storage/v1/object/public/${bucket}/${encodeURIComponent(path)}`;
  // 同路径覆盖后 CDN 仍可能缓存旧 body，用对象更新时间/ETag 做破缓存戳，避免查看时读到旧图
  const stamp = obj?.updated_at || obj?.metadata?.lastModified || obj?.metadata?.eTag || '';
  return stamp ? `${base}?v=${encodeURIComponent(stamp)}` : base;
}

/* ---------- 中文 <-> 英文 映射 ---------- */
async function loadMap(bucket) {
  const { data, error } = await db.storage.from(bucket).download(MAP_FILE);
  if (error || !data) {
    if (error) console.warn('[serverUI] 读取映射失败:', error.message);
    return {};
  }
  try {
    return JSON.parse(await data.text()) || {};
  } catch (e) {
    console.warn('[serverUI] 解析映射失败:', e.message);
    return {};
  }
}

async function saveMap(bucket, map) {
  const body = new Blob([JSON.stringify(map, null, 2)], { type: 'application/json' });
  await db.storage.from(bucket).upload(MAP_FILE, body, { upsert: true });
}

/** 目录/文件的界面显示名：优先全路径中文映射，其次末级名匹配，否则用英文原名 */
function displayName(relPath) {
  if (dirMap[relPath]) return dirMap[relPath];
  if (SYSTEM_DIRS[relPath]) return SYSTEM_DIRS[relPath];
  const base = relPath.replace(/\/$/, '');
  for (const [k, v] of Object.entries(dirMap)) {
    if (k.replace(/\/$/, '') === base) return v;
  }
  for (const [k, v] of Object.entries(SYSTEM_DIRS)) {
    if (k.replace(/\/$/, '') === base) return v;
  }
  return base;
}

/* ---------- 列表 ---------- */
async function refresh(useCachedMap = true) {
  const box = $('#server-list');
  const empty = $('#server-empty');
  const summary = $('#server-summary');
  if (!box) return;
  const { key, name } = selectedBucket();
  const bucket = SUPABASE.buckets[key];
  const pfx = prefix();

  if (useCachedMap) dirMap = await loadMap(bucket);

  const { data, error } = await db.storage.from(bucket).list(pfx, { limit: 500 });
  if (error) {
    toast('读取文件夹失败：' + error.message, 'err');
    return;
  }
  items = (data || []).filter((o) => !HIDDEN.includes(o.name));
  /* Supabase 目录条目 id/metadata 为 null，文件条目才有 */
  const isDirItem = (o) => o.metadata == null || o.id == null;
  const files = items.filter((o) => !isDirItem(o));
  const dirs = items.filter((o) => isDirItem(o));

  if (summary) {
    summary.textContent = `${name} · ${files.length} 个文件${dirs.length ? ` · ${dirs.length} 个文件夹` : ''}`;
  }

  const upBtn = $('#btn-server-up');
  if (upBtn) upBtn.disabled = !pfx;
  if (upBtn) upBtn.classList.toggle('opacity-40', !pfx);

  if (!items.length) {
    box.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  box.innerHTML = items
    .map((o) => {
      const isDir = o.metadata == null || o.id == null;
      const clean = String(o.name || '').replace(/\/+$/, '');
      const rel = isDir ? pfx + clean + '/' : pfx + clean;
      const label = escapeHtml(displayName(rel));
      const size = isDir ? '' : formatSize(o.metadata?.size || 0);
      const icon = isDir ? 'fa-folder' : 'fa-file-o';
      const clickable = isDir ? 'cursor-pointer' : '';
      const actions = isDir
        ? `<button class="btn-ghost !py-1.5 !px-3 text-xs text-red-300 hover:!bg-red-500/20" data-del-dir="${escapeHtml(rel)}"><i class="fa fa-trash"></i></button>`
        : `<a class="btn-ghost !py-1.5 !px-3 text-xs" href="${bucketUrl(bucket, rel, o)}" target="_blank" rel="noopener">查看</a>
           <button class="btn-ghost !py-1.5 !px-3 text-xs text-red-300 hover:!bg-red-500/20" data-del="${escapeHtml(rel)}"><i class="fa fa-trash"></i></button>`;
      return `<div class="flex items-center gap-3 px-5 py-3">
        <i class="fa ${icon} ${isDir ? 'text-amber-400' : 'text-slate-400'}"></i>
        <div class="flex-1 min-w-0 ${clickable}" ${isDir ? `data-dir="${escapeHtml(rel)}"` : ''}>
          <div class="text-sm text-slate-200 truncate">${label}</div>
          <div class="text-[11px] text-slate-500 truncate">${escapeHtml(rel)}${size ? ` · ${size}` : ''}${isDir ? ' · 点击进入' : ''}</div>
        </div>
        ${actions}
      </div>`;
    })
    .join('');

  box.querySelectorAll('[data-dir]').forEach((el) => {
    el.addEventListener('click', () => {
      $('#server-prefix').value = el.dataset.dir;
      refresh();
    });
  });
  box.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => removeObject(btn.dataset.del));
  });
  box.querySelectorAll('[data-del-dir]').forEach((btn) => {
    btn.addEventListener('click', () => removeDir(btn.dataset.delDir));
  });
}

/* ---------- 删除文件 ---------- */
async function removeObject(fullPath) {
  if (!fullPath) return;
  if (!confirm('确定删除「' + displayName(fullPath) + '」吗？')) return;
  const bucket = SUPABASE.buckets[selectedBucket().key];
  const { error } = await db.storage.from(bucket).remove([fullPath]);
  if (error) {
    toast('删除失败：' + error.message, 'err');
    return;
  }
  toast('已删除', 'ok');
  refresh();
}

/* ---------- 递归收集目录下所有文件 ---------- */
async function collectDir(bucket, dirRel) {
  const { data } = await db.storage.from(bucket).list(dirRel, { limit: 500 });
  let out = [];
  for (const o of data || []) {
    const isDir = o.metadata == null || o.id == null;
    const clean = String(o.name || '').replace(/\/+$/, '');
    const full = isDir ? dirRel + clean + '/' : dirRel + clean;
    if (isDir) out = out.concat(await collectDir(bucket, full));
    else out.push(full); // 递归删除时连占位 .keep 一并清掉，不过滤隐藏文件
  }
  return out;
}

/* ---------- 删除整个文件夹（含内容与映射） ---------- */
async function removeDir(dirRel) {
  if (!dirRel) return;
  if (!confirm('确定删除整个文件夹「' + displayName(dirRel) + '」及其全部内容吗？')) return;
  const bucket = SUPABASE.buckets[selectedBucket().key];
  const all = await collectDir(bucket, dirRel);
  if (all.length) {
    const { error } = await db.storage.from(bucket).remove(all);
    if (error) {
      toast('删除失败：' + error.message, 'err');
      return;
    }
  }
  const map = await loadMap(bucket);
  Object.keys(map).forEach((k) => {
    if (k === dirRel || k.startsWith(dirRel)) delete map[k];
  });
  await saveMap(bucket, map);
  toast('文件夹已删除', 'ok');
  refresh();
}

/* ---------- 新建文件夹 ---------- */
function showErr(msg) {
  const el = $('#sf-err');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
}
function clearErr() {
  const el = $('#sf-err');
  if (el) { el.textContent = ''; el.classList.add('hidden'); }
}

async function createFolder() {
  const cn = ($('#sf-cn').value || '').trim();
  let en = ($('#sf-en').value || '').trim().toLowerCase();
  clearErr();

  if (!cn) return showErr('请填写中文显示名');
  if (en && !/^[a-z0-9_-][a-z0-9_-]*$/.test(en)) {
    return showErr('英文标识仅限英文小写、数字、下划线或横线');
  }
  if (!en) en = 'folder_' + Math.random().toString(36).slice(2, 8);

  const bucket = SUPABASE.buckets[selectedBucket().key];
  const dirRel = prefix() + en + '/';

  const keep = new Blob([''], { type: 'text/plain' });
  const { error: ue } = await db.storage.from(bucket).upload(dirRel + '.keep', keep, { upsert: true });
  if (ue) return showErr('创建失败：' + ue.message);

  const map = await loadMap(bucket);
  map[dirRel] = cn;
  await saveMap(bucket, map);
  dirMap[dirRel] = cn; // 先同步内存映射，避免紧接着的列表读到旧缓存

  close('folder-modal');
  $('#sf-cn').value = '';
  $('#sf-en').value = '';
  toast('文件夹「' + cn + '」已创建', 'ok');
  refresh(false);
}

async function handleUpload(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const bucket = SUPABASE.buckets[selectedBucket().key];
  const pfx = prefix();
  let ok = 0;

  for (const file of files) {
    const path = pfx + file.name;
    const { error } = await db.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) {
      toast(`「${file.name}」上传失败：${error.message}`, 'err');
      continue;
    }
    ok += 1;
  }
  if (ok) toast(`已上传 ${ok} 个文件`, 'ok');
  refresh();
}

export function initServerUI() {
  const sel = $('#server-bucket');
  if (sel) {
    sel.innerHTML = CFG.serverBuckets
      .map((b) => `<option value="${b.key}">${escapeHtml(b.name)}</option>`)
      .join('');
    sel.addEventListener('change', refresh);
  }
  const refreshBtn = $('#btn-server-refresh');
  if (refreshBtn) refreshBtn.addEventListener('click', refresh);

  const upBtn = $('#btn-server-up');
  if (upBtn) upBtn.addEventListener('click', () => {
    const parent = parentPrefix();
    const input = $('#server-prefix');
    if (input) input.value = parent;
    refresh();
  });

  const folderBtn = $('#btn-server-folder');
  if (folderBtn) folderBtn.addEventListener('click', () => { clearErr(); open('folder-modal'); });
  const cancelSf = $('#cancel-sf');
  if (cancelSf) cancelSf.addEventListener('click', () => close('folder-modal'));
  const confirmSf = $('#confirm-sf');
  if (confirmSf) confirmSf.addEventListener('click', createFolder);

  const uploadBtn = $('#btn-server-upload');
  const fileInput = $('#server-file');
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      handleUpload(fileInput.files);
      fileInput.value = '';
    });
  }
  const prefixInput = $('#server-prefix');
  if (prefixInput) prefixInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') refresh();
  });
}

export function renderServerView() {
  refresh();
}
