/* ============================================================
   ui/serverUI.js · 服务器文件夹（超管专属）
   ------------------------------------------------------------
   把每个存储桶当作一个“文件夹”，可在指定目录前缀下
   上传 / 查看 / 删除对象。仅超级管理员进入此视图（路由门禁）。
   ============================================================ */

import { $, escapeHtml, formatSize } from '../utils.js';
import { db } from '../data/client.js';
import { SUPABASE as CFG } from '../config.js';
import { toast } from './toast.js';

const SUPABASE = CFG;

let items = [];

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

function bucketUrl(bucket, path) {
  return `${SUPABASE.url}/storage/v1/object/public/${bucket}/${encodeURIComponent(path)}`;
}

async function refresh() {
  const box = $('#server-list');
  const empty = $('#server-empty');
  const summary = $('#server-summary');
  if (!box) return;
  const { key, name } = selectedBucket();
  const bucket = SUPABASE.buckets[key];
  const pfx = prefix();

  const { data, error } = await db.storage.from(bucket).list(pfx, { limit: 500 });
  if (error) {
    toast('读取文件夹失败：' + error.message, 'err');
    return;
  }
  items = data || [];
  const files = items.filter((o) => !o.name.endsWith('/'));
  const dirs = items.filter((o) => o.name.endsWith('/'));

  if (summary) {
    summary.textContent = `${name} · ${files.length} 个文件${dirs.length ? ` · ${dirs.length} 个目录` : ''}`;
  }

  if (!items.length) {
    box.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  box.innerHTML = items
    .map((o) => {
      const isDir = o.name.endsWith('/');
      const full = pfx + o.name;
      const size = isDir ? '' : formatSize(o.metadata?.size || 0);
      const icon = isDir ? 'fa-folder' : 'fa-file-o';
      return `<div class="flex items-center gap-3 px-5 py-3">
        <i class="fa ${icon} ${isDir ? 'text-amber-400' : 'text-slate-400'}"></i>
        <div class="flex-1 min-w-0">
          <div class="text-sm text-slate-200 truncate">${escapeHtml(o.name)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(full)}${size ? ` · ${size}` : ''}</div>
        </div>
        ${isDir ? '' : `
          <a class="btn-ghost !py-1.5 !px-3 text-xs" href="${bucketUrl(bucket, full)}" target="_blank" rel="noopener">查看</a>
          <button class="btn-ghost !py-1.5 !px-3 text-xs text-red-300 hover:!bg-red-500/20" data-del="${escapeHtml(full)}"><i class="fa fa-trash"></i></button>`}
      </div>`;
    })
    .join('');

  box.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => removeObject(btn.dataset.del));
  });
}

async function removeObject(fullPath) {
  if (!fullPath) return;
  if (!confirm('确定删除「' + fullPath + '」吗？')) return;
  const bucket = SUPABASE.buckets[selectedBucket().key];
  const { error } = await db.storage.from(bucket).remove([fullPath]);
  if (error) {
    toast('删除失败：' + error.message, 'err');
    return;
  }
  toast('已删除', 'ok');
  refresh();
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
