/* ============================================================
   ui/uploadUI.js · 上传区（拖拽 / 选择 / 进度）
   ------------------------------------------------------------
   进度条只是"阶段反馈"：Supabase Storage 的 upload 不暴露字节级进度，
   因此这里按 准备 → 传输 → 落库 → 完成 四个阶段推进。
   ============================================================ */

import { $, escapeHtml, formatSize, fileKindOf } from '../utils.js';
import { TYPE_ICON, TYPE_COLOR, LIMITS } from '../config.js';
import * as fileService from '../services/fileService.js';
import * as logService from '../services/logService.js';
import { toast } from './toast.js';
import { updateStats } from './filesUI.js';

const rows = new Map(); // File -> { el, bar, status }

function createRow(file) {
  const kind = fileKindOf(file.name);
  const el = document.createElement('div');
  el.className = 'glass-card !rounded-xl px-4 py-3 flex items-center gap-3 !bg-white/5';
  el.innerHTML = `<i class="fa ${TYPE_ICON[kind] || TYPE_ICON.other} ${TYPE_COLOR[kind] || TYPE_COLOR.other}"></i>
    <div class="flex-1 min-w-0">
      <div class="text-sm text-slate-200 truncate">${escapeHtml(file.name)}
        <span class="text-xs text-slate-500">(${formatSize(file.size)})</span></div>
      <div class="w-full bg-slate-700/60 rounded-full h-1.5 mt-2">
        <div class="progbar h-1.5 rounded-full" style="width:0%"></div>
      </div>
    </div>
    <span class="text-xs text-slate-400 shrink-0 w-20 text-right">等待中…</span>`;
  $('#upload-status').appendChild(el);
  return { el, bar: el.querySelector('.progbar'), status: el.querySelector('span') };
}

function setProgress(file, percent, text, tone) {
  const row = rows.get(file);
  if (!row) return;
  row.bar.style.width = `${percent}%`;
  if (text) {
    row.status.textContent = text;
    row.status.className = 'text-xs shrink-0 w-20 text-right ' + (tone || 'text-slate-400');
  }
}

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;

  files.forEach((file) => {
    if (file.size > LIMITS.maxFileSize) {
      toast(`「${file.name}」超过 500MB 上限，已跳过`, 'warn');
      return;
    }
    rows.set(file, createRow(file));
  });

  const uploaded = await fileService.uploadFiles(
    files.filter((f) => f.size <= LIMITS.maxFileSize),
    {
      onStart: (file) => setProgress(file, 8, '准备中…'),
      onProgress: (file, percent) => {
        const text = percent >= 100 ? '✓ 已上传' : percent >= 75 ? '写入记录…' : '上传中…';
        setProgress(file, percent, text, percent >= 100 ? 'text-emerald-400' : 'text-slate-400');
      },
      onDone: (file) => {
        setProgress(file, 100, '✓ 已上传', 'text-emerald-400');
        logService.add(`上传了「${file.name}」（${formatSize(file.size)}）`, 'ok');
        setTimeout(() => {
          rows.get(file)?.el.remove();
          rows.delete(file);
        }, 1800);
      },
      onError: (file, err) => {
        setProgress(file, 100, '失败', 'text-red-400');
        logService.add(`上传「${file.name}」失败：${err.message}`, 'err');
        toast(`「${file.name}」上传失败：${err.message}`, 'err');
      }
    }
  );

  updateStats();
  if (uploaded) toast(`已成功上传 ${uploaded} 个文件`, 'ok');
}

export function initUploadUI() {
  const dropArea = $('#drop-area');
  const input = $('#file-input');

  $('#btn-select').addEventListener('click', (event) => {
    event.stopPropagation();
    input.click();
  });
  dropArea.addEventListener('click', () => input.click());

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((name) => {
    dropArea.addEventListener(name, (event) => event.preventDefault());
  });
  dropArea.addEventListener('dragover', () => dropArea.classList.add('over'));
  dropArea.addEventListener('dragleave', () => dropArea.classList.remove('over'));
  dropArea.addEventListener('drop', (event) => {
    dropArea.classList.remove('over');
    handleFiles(event.dataTransfer.files);
  });

  input.addEventListener('change', () => {
    handleFiles(input.files);
    input.value = '';
  });
}