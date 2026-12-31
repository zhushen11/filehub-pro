/* ============================================================
   services/avatarService.js · 头像读取、裁剪导出与上传
   ------------------------------------------------------------
   选图 → 裁剪弹窗内拖动/缩放调整 → 按当前裁剪框导出方形 webp
   → 上传 xttop/toxiang/{uid}.webp。展示层用 avatarUrl(uid) 拼公网地址。
   ============================================================ */

import * as avatarRepo from '../data/avatarRepo.js';
import { SUPABASE } from '../config.js';
import { state } from '../core/store.js';

/** 头像公网地址（uid 为空返回空串）；刚上传的新图优先用内存缓存，避免同路径读到旧缓存 */
function versionStamp(uid) {
  try { return localStorage.getItem('fh-avatar-ver:' + uid) || ''; } catch { return ''; }
}

export function getAvatarUrl(uid) {
  if (!uid) return '';
  if (state.avatarCache && state.avatarCache.uid === uid && state.avatarCache.dataUrl) {
    return state.avatarCache.dataUrl;
  }
  const base = avatarRepo.avatarUrl(uid);
  // 同路径覆盖后 CDN 仍可能缓存旧 body，拼版本戳改变缓存键，确保刷新后取到最新对象
  const v = versionStamp(uid) || state.avatarBust;
  return base + (base.includes('?') ? '&' : '?') + 'v=' + v;
}

/** 读取图片文件为 HTMLImageElement（Promise） */
export function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('请选择图片文件'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解码失败，请更换图片'));
      img.onload = () => resolve(img);
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * 按裁剪参数把图片导出方形 webp。
 * @param {HTMLImageElement} img 原始图片
 * @param {{view:number, scale:number, ox:number, oy:number}} opt
 *   view  裁剪框显示边长（CSS 像素）
 *   scale 显示相对原图的缩放倍率
 *   ox/oy 图片相对裁剪框的显示偏移（可为负）
 */
export function exportCropped(img, { view, scale, ox, oy }) {
  const size = SUPABASE.avatarSize;
  const iw = img.width, ih = img.height;
  // 源图坐标系下的裁剪窗口
  let sx = -ox / scale;
  let sy = -oy / scale;
  let sw = view / scale;
  let sh = view / scale;
  sx = Math.min(Math.max(0, sx), Math.max(0, iw - sw));
  sy = Math.min(Math.max(0, sy), Math.max(0, ih - sh));
  sw = Math.min(sw, iw - sx);
  sh = Math.min(sh, ih - sy);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('头像压缩失败'));
      resolve({ blob, dataUrl: canvas.toDataURL('image/webp', 0.85) });
    }, 'image/webp', 0.85);
  });
}

/** 上传已导出的头像 Blob，写入内存缓存并返回可立即预览的 dataUrl */
export async function uploadBlob(blob, dataUrl) {
  const session = state.session;
  if (!session?.uid) throw new Error('请先登录后再设置头像');
  await avatarRepo.uploadAvatar(session.uid, blob);
  try { localStorage.setItem('fh-avatar-ver:' + session.uid, String(Date.now())); } catch {}
  state.avatarCache = { uid: session.uid, dataUrl };
  return dataUrl;
}

/** 删除当前登录用户头像，恢复默认 */
export async function removeCurrent() {
  const session = state.session;
  if (!session?.uid) throw new Error('请先登录');
  await avatarRepo.removeAvatar(session.uid);
  try { localStorage.removeItem('fh-avatar-ver:' + session.uid); } catch {}
  state.avatarCache = { uid: '', dataUrl: '' };
}
