/* ============================================================
   data/avatarRepo.js · 用户头像存储
   ------------------------------------------------------------
   头像统一存 yftop/toxiang/{uid}.webp，公网按此约定路径直读；
   不建数据库列，换头像 upsert 覆盖同名对象。
   ============================================================ */

import { db, countRequest } from './client.js';
import { SUPABASE } from '../config.js';

const BUCKET = SUPABASE.buckets.image;
const FOLDER = SUPABASE.avatarFolder;

export function avatarPath(uid) {
  return `${FOLDER}/${uid}.webp`;
}

/** 头像公网地址；uid 为空时返回空串，上层回退首字头像 */
export function avatarUrl(uid) {
  if (!uid) return '';
  return `${SUPABASE.url}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(avatarPath(uid))}`;
}

/** 上传/覆盖头像（webp Blob） */
export async function uploadAvatar(uid, blob) {
  countRequest();
  const { error } = await db.storage
    .from(BUCKET)
    .upload(avatarPath(uid), blob, { upsert: true, contentType: 'image/webp' });
  if (error) throw new Error('头像上传失败：' + error.message);
}

/** 删除头像（恢复默认首字头像）；对象不存在时忽略 */
export async function removeAvatar(uid) {
  if (!uid) return;
  countRequest();
  const { error } = await db.storage.from(BUCKET).remove([avatarPath(uid)]);
  if (error && !/not found|NoSuchKey|404/i.test(error.message)) {
    throw new Error('头像删除失败：' + error.message);
  }
}
