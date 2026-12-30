/* ============================================================
   services/fileService.js · 文件业务
   ------------------------------------------------------------
   上传流程：Storage 存二进制 → files 表写元数据 → 刷新列表
   删除流程：先删元数据（不可见）→ 再删对象 → 刷新列表，失败则回滚
   ============================================================ */

import * as fileRepo from '../data/fileRepo.js';
import { state, setFiles } from '../core/store.js';
import { featuredIds, setFeatured } from './settingsService.js';
import { buildObjectPath, withTimeout, fileKindOf } from '../utils.js';
import { canDeleteFile } from './permission.js';
import { LIMITS, TIMING } from '../config.js';

/* ---------- 读取 ---------- */
export async function refreshFiles() {
  const files = await fileRepo.list();
  setFiles(files);
  return files;
}

/* ---------- 可见范围 ----------
 * 游客（未登录）只看得到管理员设为"对外展示"的文件；
 * 登录后看到全部。这是界面级门禁，真正的边界仍需 RLS（见 README 安全债）。
 */
export function isGuest() {
  return !state.session;
}

export function visibleFiles() {
  if (!isGuest()) return state.files;
  const legacy = new Set(featuredIds());
  /* 新：files.is_public 列（数据库真实字段，RLS 可直接用）
     旧：settings.featured_files 清单（升级脚本没跑时的兼容） */
  return state.files.filter((f) => (f.isPublic === true) || (f.isPublic === undefined && legacy.has(f.id)));
}

/**
 * 列表查询（搜索 / 类型 / 排序）
 * 纯计算，不触网，便于在输入框上做防抖调用。
 */
export function queryFiles({ keyword = '', type = 'all', sort = 'new' } = {}) {
  const kw = keyword.trim().toLowerCase();
  const list = visibleFiles().filter((f) => {
    const matchKw = !kw || f.name.toLowerCase().includes(kw);
    const matchType = type === 'all' || f.type === type;
    return matchKw && matchType;
  });

  const sorters = {
    new: (a, b) => b.time.localeCompare(a.time),
    old: (a, b) => a.time.localeCompare(b.time),
    name: (a, b) => a.name.localeCompare(b.name),
    size: (a, b) => b.size - a.size
  };
  return list.sort(sorters[sort] || sorters.new);
}

export function stats() {
  const files = visibleFiles();
  return {
    count: files.length,
    totalSize: files.reduce((sum, f) => sum + (f.size || 0), 0)
  };
}

export function typeDistribution() {
  const counter = { image: 0, video: 0, text: 0, doc: 0, other: 0 };
  visibleFiles().forEach((f) => {
    counter[f.type] = (counter[f.type] || 0) + 1;
  });
  return counter;
}

export function findById(id) {
  return state.files.find((f) => f.id === id) || null;
}

export function previewUrl(file) {
  return fileRepo.publicUrl(file.id, file.type);
}

export function thumbnailUrl(file) {
  return fileRepo.thumbUrl(file);
}

/* ---------- 上传 ---------- */
/**
 * 上传一批文件。回调只负责"画进度"，逻辑与界面解耦。
 * @param {FileList|File[]} files
 * @param {{onStart?:Function,onProgress?:Function,onDone?:Function,onError?:Function}} hooks
 */
export async function uploadFiles(files, hooks = {}) {
  const session = state.session;
  if (!session) throw new Error('请先登录后再上传文件');

  const list = Array.from(files || []);
  let uploaded = 0;

  for (const file of list) {
    if (file.size > LIMITS.maxFileSize) {
      hooks.onError?.(file, new Error('超过 500MB 单文件上限'));
      continue;
    }

    const path = buildObjectPath(file);
    const kind = fileKindOf(file.name);
    hooks.onStart?.(file, path);

    try {
      hooks.onProgress?.(file, 15);
      await fileRepo.uploadObject(path, file, kind);

      hooks.onProgress?.(file, 75);
      await fileRepo.insert({
        id: path,
        name: file.name,
        size: file.size,
        type: kind,
        uploader: session.username
      });

      hooks.onProgress?.(file, 100);
      hooks.onDone?.(file, path);
      uploaded += 1;
    } catch (err) {
      hooks.onError?.(file, err);
    }
  }

  if (uploaded) await refreshFiles();
  return uploaded;
}

/* ---------- 删除 ---------- */
export async function deleteFile(file) {
  if (!file) throw new Error('文件不存在');
  if (!canDeleteFile(file, state.session, state.users)) throw new Error('无权限删除该文件');

  // 先删记录：列表立即不再展示，避免"点了没反应"
  await fileRepo.removeRecord(file.id);
  setFiles(state.files.filter((f) => f.id !== file.id));

  /* 从公开清单里摘掉，否则游客视角会留下一个点不开的幽灵卡片 */
  if (featuredIds().includes(file.id)) {
    try {
      await setFeatured(file.id, false);
    } catch (err) {
      console.warn('[fileService] 移出公开清单失败:', err.message);
    }
  }

  // 再删对象：失败只告警（留下孤儿对象好过留下"删不掉的记录"）
  try {
    await withTimeout(fileRepo.removeObject(file.id, file.type), TIMING.requestTimeout, '对象删除超时');
  } catch (err) {
    console.warn('[fileService] 存储对象删除失败，可能产生孤儿文件:', err.message);
  }

  await refreshFiles();
}

/* ---------- 下载 ---------- */
export async function downloadFile(file) {
  if (!file) throw new Error('文件不存在');
  const url = previewUrl(file);

  // 大文件走新窗口直链，避免一次性读进内存
  if (file.size >= LIMITS.directDownload) {
    window.open(url, '_blank', 'noopener');
    return 'external';
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`下载失败（HTTP ${response.status}）`);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
  return 'blob';
}

/* ---------- 文本预览 ---------- */
export async function fetchTextPreview(file) {
  if (file.size > LIMITS.textPreviewBytes) return null;
  // 加超时：避免弱网时预览弹窗一直转圈
  const response = await withTimeout(fetch(previewUrl(file)), 5000, '文本读取超时');
  if (!response.ok) throw new Error('文本读取失败');
  return response.text();
}