/* ============================================================
   data/settingsRepo.js · 全局设置（键值表）
   ------------------------------------------------------------
   settings 表结构：key(text, pk) + value(jsonb)
   目前使用两个键：nav_links / global_bg
   ============================================================ */

import { db, T, unwrap, countRequest } from './client.js';

const TABLE = T.settings;

export async function load() {
  countRequest();
  const rows = unwrap(await db.from(TABLE).select('key,value'), '设置加载失败') || [];
  const result = { globalBg: '', navLinks: [] };
  rows.forEach((row) => {
    if (row.key === 'nav_links') result.navLinks = Array.isArray(row.value) ? row.value : [];
    if (row.key === 'global_bg') result.globalBg = typeof row.value === 'string' ? row.value : '';
  });
  return result;
}

export async function save(key, value) {
  countRequest();
  unwrap(await db.from(TABLE).upsert({ key, value }), '设置保存失败');
}