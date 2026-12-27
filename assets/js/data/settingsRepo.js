/* ============================================================
   data/settingsRepo.js · 全局设置（键值表）
   ------------------------------------------------------------
   settings 表结构：key(text, pk) + value(jsonb)
   目前使用三个键：nav_links / global_bg / featured_files（游客可见的文件 id 清单）
   ============================================================ */

import { db, T, unwrap, countRequest } from './client.js';
import { SETTINGS_KEYS } from '../config.js';

const TABLE = T.settings;

export async function load() {
  countRequest();
  const rows = unwrap(await db.from(TABLE).select('key,value'), '设置加载失败') || [];
  const result = { globalBg: '', navLinks: [], featured: [] };
  rows.forEach((row) => {
    if (row.key === SETTINGS_KEYS.navLinks) result.navLinks = Array.isArray(row.value) ? row.value : [];
    if (row.key === SETTINGS_KEYS.globalBg) result.globalBg = typeof row.value === 'string' ? row.value : '';
    if (row.key === SETTINGS_KEYS.featured) {
      result.featured = Array.isArray(row.value) ? row.value.filter((id) => typeof id === 'string') : [];
    }
  });
  return result;
}

export async function save(key, value) {
  countRequest();
  unwrap(await db.from(TABLE).upsert({ key, value }), '设置保存失败');
}