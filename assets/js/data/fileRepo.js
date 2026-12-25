/* ============================================================
   data/fileRepo.js · 文件元数据 + Storage 对象访问
   ------------------------------------------------------------
   一个"文件"由两部分组成：
   1. files 表  —— 元数据（名称、大小、类型、上传者）
   2. Storage 桶 —— 实际二进制
   这一层只负责"存取"，不做权限判断、不碰界面。
   ============================================================ */

import { db, T, BUCKET, unwrap, countRequest } from './client.js';
import { SUPABASE } from '../config.js';
import { formatTimestamp, encodePath } from '../utils.js';

const TABLE = T.files;
const BUCKET_NAME = BUCKET.files;

export async function list() {
  countRequest();
  const rows = unwrap(
    await db
      .from(TABLE)
      .select('id,name,size,type,uploader,created_at')
      .order('created_at', { ascending: false }),
    '文件列表加载失败'
  ) || [];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    size: Number(r.size) || 0,
    type: r.type || 'other',
    uploader: r.uploader || '',
    time: formatTimestamp(r.created_at)
  }));
}

export async function uploadObject(path, file) {
  countRequest();
  unwrap(await db.storage.from(BUCKET_NAME).upload(path, file), `上传「${file.name}」失败`);
}

export async function removeObject(path) {
  countRequest();
  unwrap(await db.storage.from(BUCKET_NAME).remove([path]), '删除存储对象失败');
}

export async function insert(meta) {
  countRequest();
  unwrap(await db.from(TABLE).insert(meta), '写入文件记录失败');
}

export async function removeRecord(id) {
  countRequest();
  unwrap(await db.from(TABLE).delete().eq('id', id), '删除文件记录失败');
}

/** 公开访问地址（可选图片变换参数） */
export function publicUrl(id, { width, height, resize = 'cover' } = {}) {
  let url = `${SUPABASE.url}/storage/v1/object/public/${BUCKET_NAME}/${encodePath(id)}`;
  if (width) {
    url += `?width=${width}`;
    if (height) url += `&height=${height}`;
    url += `&resize=${resize}`;
  }
  return url;
}

/** 缩略图地址：交给 Supabase 图片变换，不再本地生成 base64 */
export function thumbUrl(file, width = 480, height = 320) {
  if (file.type !== 'image') return '';
  return publicUrl(file.id, { width, height });
}