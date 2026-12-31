/* ============================================================
   data/avatarRepo.js · 用户头像存储
   ------------------------------------------------------------
   头像统一存 xttop/toxiang/{uid}.webp，公网按此约定路径直读；
   不建数据库列，换头像先删旧对象再传新图，不残留多份。
   ============================================================ */

import { db, countRequest } from './client.js';
import { SUPABASE } from '../config.js';

const BUCKET = SUPABASE.buckets[SUPABASE.avatarBucketKey];
const FOLDER = SUPABASE.avatarFolder;

export function avatarPath(uid) {
  return `${FOLDER}/${uid}.webp`;
}

/** 头像公网地址；uid 为空时返回空串，上层回退首字头像 */
export function avatarUrl(uid) {
  if (!uid) return '';
  return `${SUPABASE.url}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(avatarPath(uid))}`;
}

/** 上传新头像：先删除该用户旧头像对象（不存在/无权限则忽略），再写入新 webp Blob；
 *  若旧对象未删净导致同名冲突，回退覆盖上传，保证头像一定更新成功、不留旧图 */
export async function uploadAvatar(uid, blob) {
  countRequest();
  await removeAvatar(uid).catch(() => {});
  let res = await db.storage
    .from(BUCKET)
    .upload(avatarPath(uid), blob, { upsert: false, contentType: 'image/webp' });
  if (res.error && /409|duplicate|already exists|conflict|unique/i.test(res.error.message)) {
    res = await db.storage
      .from(BUCKET)
      .upload(avatarPath(uid), blob, { upsert: true, contentType: 'image/webp' });
  }
  if (res.error) throw new Error('头像上传失败：' + res.error.message);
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
