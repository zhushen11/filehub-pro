/* ============================================================
   data/fileRepo.js · 文件元数据 + Storage 对象访问
   ------------------------------------------------------------
   一个"文件"由两部分组成：
   1. files 表  —— 元数据（名称、大小、类型、上传者）
   2. Storage 桶 —— 实际二进制
   这一层只负责"存取"，不做权限判断、不碰界面。
   ============================================================ */

import { db, T, unwrap, countRequest } from './client.js';
import { SUPABASE } from '../config.js';
import { formatTimestamp, encodePath } from '../utils.js';

const TABLE = T.files;

/** 图片进 yftop，其余（视频/文本/文档/其他）进 yftxt */
function bucketFor(type) {
  return type === 'image' ? SUPABASE.buckets.image : SUPABASE.buckets.doc;
}

export async function list() {
  countRequest();
  const rows = unwrap(
    await db
      .from(TABLE)
      /* select('*')：升级前后列不同（新增 is_public），用通配避免"列不存在"整表查询失败 */
      .select('*')
      .order('created_at', { ascending: false }),
    '文件列表加载失败'
  ) || [];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    size: Number(r.size) || 0,
    type: r.type || 'other',
    uploader: r.uploader || '',
    time: formatTimestamp(r.created_at),
    /* 升级前没有这一列：undefined 时上层回落到 settings 里的旧清单 */
    isPublic: typeof r.is_public === 'boolean' ? r.is_public : undefined
  }));
}

export async function uploadObject(path, file, type) {
  countRequest();
  const bucket = bucketFor(type);
  unwrap(await db.storage.from(bucket).upload(path, file), `上传「${file.name}」失败`);
}

export async function removeObject(path, type) {
  countRequest();
  const bucket = bucketFor(type);
  unwrap(await db.storage.from(bucket).remove([path]), '删除存储对象失败');
}

export async function insert(meta) {
  countRequest();
  unwrap(await db.from(TABLE).insert(meta), '写入文件记录失败');
}

/** 设置/取消"对外展示"（数据库列 is_public，RLS 只允许管理员写） */
export async function setPublic(id, on) {
  countRequest();
  const { error } = await db.from(TABLE).update({ is_public: !!on }).eq('id', id);
  if (error) {
    const msg = String(error.message || '');
    if (/column .* does not exist|schema cache/i.test(msg)) throw new Error('需要先在 Supabase 执行升级脚本 upgrade-auth-rls.sql');
    if (/row-level security|permission denied/i.test(msg)) throw new Error('数据库拒绝了这次修改：请确认当前账号是管理员');
    throw new Error('修改公开状态失败：' + msg);
  }
}

export async function removeRecord(id) {
  countRequest();
  unwrap(await db.from(TABLE).delete().eq('id', id), '删除文件记录失败');
}

/** 公开访问地址（可选图片变换参数） */
export function publicUrl(id, type, { width, height, resize = 'cover' } = {}) {
  const bucket = bucketFor(type);
  let url = `${SUPABASE.url}/storage/v1/object/public/${bucket}/${encodePath(id)}`;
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
  return publicUrl(file.id, file.type, { width, height });
}