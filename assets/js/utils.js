/* ============================================================
   utils.js · 通用工具层
   ------------------------------------------------------------
   纯函数集合：格式化、转义、校验、异步控制。
   不依赖 DOM 之外的任何模块，也不持有状态。
   ============================================================ */

import { TYPE_EXT } from './config.js';

/* ---------- DOM 便捷选择 ---------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- 转义 ---------- */
const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPE_MAP[c]);
}

/* ---------- 格式化 ---------- */
export function formatSize(bytes) {
  const b = Number(bytes) || 0;
  if (b <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
  return (b / Math.pow(1024, i)).toFixed(i ? 2 : 0) + ' ' + units[i];
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

/** 把 Supabase 的 ISO 时间串裁成 'YYYY-MM-DD HH:mm:ss' */
export function formatTimestamp(iso) {
  if (!iso) return '';
  return String(iso).slice(0, 19).replace('T', ' ');
}

export function formatClock(date = new Date()) {
  return date.toLocaleTimeString();
}

/* ---------- 文件类型 ---------- */
export function extOf(name) {
  const idx = String(name || '').lastIndexOf('.');
  return idx < 0 ? '' : String(name).slice(idx + 1).toLowerCase();
}

export function fileKindOf(name) {
  const ext = extOf(name);
  for (const kind of Object.keys(TYPE_EXT)) {
    if (TYPE_EXT[kind].includes(ext)) return kind;
  }
  return 'other';
}

/* ---------- 校验 ---------- */
export const is = {
  username: (v) => /^[a-zA-Z0-9_]{3,20}$/.test(v),
  password: (v) => typeof v === 'string' && v.length >= 6,
  url: (v) => /^(https?:\/\/|\/|[\w-]+\.html?$|#)/i.test(v)
};

/* ---------- 密码散列 ----------
 * 保留原有算法（与线上数据兼容）：非加密用途，仅用于"避免明文入库"。
 * 若要真正安全，应改为 Supabase Auth 或服务端 bcrypt，详见 README「安全债」。
 */
export function hashPassword(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const text = String(str ?? '');
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}

/* ---------- 异步控制 ---------- */
export function debounce(fn, ms = 300) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}

export function withTimeout(promise, ms, message = '请求超时') {
  let timer;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 生成存储路径：时间戳_随机串_原文件名（保留原扩展名） */
export function buildObjectPath(file) {
  const safeName = String(file.name || 'file').replace(/[/\\]/g, '_');
  const random = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${random}_${safeName}`;
}

/** 逐段 encode，避免文件名里的 # ? 空格 破坏 URL */
export function encodePath(path) {
  return String(path).split('/').map(encodeURIComponent).join('/');
}