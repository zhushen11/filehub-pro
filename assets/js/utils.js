/* ============================================================
   utils.js · 通用工具层
   ------------------------------------------------------------
   纯函数集合：格式化、转义、校验、异步控制。
   不依赖 DOM 之外的任何模块，也不持有状态。
   ============================================================ */

import { TYPE_EXT, AUTH } from './config.js';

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
/* ---------- 输入校验 ----------
 * 用户名：中文 / 拼音字母 / 数字 / 下划线，3-20 个字符
 * 密码：只允许数字和字母（拼音），6-20 位
 */
export const ACCOUNT_RE = /^[\u4e00-\u9fa5A-Za-z0-9_]{3,20}$/;
export const PASSWORD_RE = /^[A-Za-z0-9]{6,64}$/;   // 6 位以上，只允许数字和字母

export const is = {
  username: (v) => ACCOUNT_RE.test(v),
  password: (v) => typeof v === 'string' && PASSWORD_RE.test(v),
  url: (v) => /^(https?:\/\/|\/|[\w-]+\.html?$|#)/i.test(v)
};

/* ---------- 账号 → 内部邮箱 ----------
 * Supabase Auth 只认邮箱，所以把「中文名 / 拼音 / 数字 / 手机号」映射成固定域名邮箱：
 *   · 纯 ASCII 账号 → 原样小写
 *   · 中文等非 ASCII → u + 稳定哈希（同一个人每次算出的地址一致）
 *   · 11 位手机号     → 手机号专属域
 */
export function normalizePhoneAccount(input) {
  let raw = String(input || '').replace(/[\s\-()]/g, '');
  if (raw.startsWith('+86')) raw = raw.slice(3);
  else if (raw.startsWith('0086')) raw = raw.slice(4);
  else if (raw.startsWith('86') && raw.length === 13) raw = raw.slice(2);
  return raw;
}

export function isAsciiAccount(name) {
  return /^[a-z0-9._-]{3,20}$/i.test(String(name || ''));
}

export function toAccountEmail(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (raw.includes('@')) return raw.toLowerCase();
  const phone = normalizePhoneAccount(raw);
  if (/^1[3-9]\d{9}$/.test(phone)) return `${phone}@${AUTH.phoneDomain}`;
  if (isAsciiAccount(raw)) return `${raw.toLowerCase()}@${AUTH.accountDomain}`;
  return `u${hashPassword('fh:' + raw)}@${AUTH.accountDomain}`;
}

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