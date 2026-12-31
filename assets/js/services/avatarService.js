/* ============================================================
   services/avatarService.js · 头像压缩与上传
   ------------------------------------------------------------
   选图 → 居中裁剪方形 → webp 压缩 → 上传 yftop/toxiang/{uid}.webp。
   展示层用 avatarUrl(uid) 拼公网地址，img 加载失败回退首字头像。
   ============================================================ */

import * as avatarRepo from '../data/avatarRepo.js';
import { SUPABASE } from '../config.js';
import { state } from '../core/store.js';

/** 头像公网地址（uid 为空返回空串） */
export function getAvatarUrl(uid) {
  return avatarRepo.avatarUrl(uid);
}

/** 把图片居中裁剪成方形并压缩为 webp */
function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('请选择图片文件'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解码失败，请更换图片'));
      img.onload = () => {
        const size = SUPABASE.avatarSize;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('头像压缩失败'));
          resolve({ blob, dataUrl: canvas.toDataURL('image/webp', 0.85) });
        }, 'image/webp', 0.85);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/** 上传当前登录用户的头像，返回可立即预览的 dataUrl */
export async function uploadFromFile(file) {
  const session = state.session;
  if (!session?.uid) throw new Error('请先登录后再设置头像');
  const { blob, dataUrl } = await compressAvatar(file);
  await avatarRepo.uploadAvatar(session.uid, blob);
  return dataUrl;
}

/** 删除当前登录用户头像，恢复默认 */
export async function removeCurrent() {
  const session = state.session;
  if (!session?.uid) throw new Error('请先登录');
  await avatarRepo.removeAvatar(session.uid);
}
