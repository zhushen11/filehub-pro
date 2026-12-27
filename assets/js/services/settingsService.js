/* ============================================================
   services/settingsService.js · 设置与外观
   ------------------------------------------------------------
   数据来源优先级：个人背景（localStorage）> 全局背景（settings 表）> 默认预设
   全局背景写库；个人背景只写本机，避免把大图塞进数据库。
   ============================================================ */

import * as settingsRepo from '../data/settingsRepo.js';
import * as fileRepo from '../data/fileRepo.js';
import { state, setSettings, setFiles } from '../core/store.js';
import { PRESET_BGS, LIMITS, STORAGE_KEYS, SETTINGS_KEYS } from '../config.js';
import { canFeatureFile } from './permission.js';

const DEFAULT_BG = PRESET_BGS[0].css;

export async function refreshSettings() {
  const settings = await settingsRepo.load();
  setSettings(settings);
  return settings;
}

/* ---------- 背景读取 ---------- */
function userBgKey(username) {
  return STORAGE_KEYS.userBg + username;
}

export function getUserBg(username) {
  if (!username) return '';
  try {
    return localStorage.getItem(userBgKey(username)) || '';
  } catch {
    return '';
  }
}

/** 实际生效的背景值 */
export function effectiveBg() {
  const personal = getUserBg(state.session?.username);
  if (personal) return personal;
  return state.settings.globalBg || DEFAULT_BG;
}

/* ---------- 背景写入 ---------- */
export function setUserBg(value) {
  const username = state.session?.username;
  if (!username) throw new Error('请先登录');
  try {
    localStorage.setItem(userBgKey(username), value);
  } catch {
    throw new Error('本地存储空间不足，请改用更小的背景图');
  }
}

export async function setGlobalBg(value) {
  if (state.session?.role !== 'super') throw new Error('仅超级管理员可设置全局背景');
  await settingsRepo.save('global_bg', value);
  setSettings({ ...state.settings, globalBg: value });
}

export function clearUserBg() {
  const username = state.session?.username;
  if (!username) return;
  try {
    localStorage.removeItem(userBgKey(username));
  } catch {
    /* ignore */
  }
}

/** 把背景值应用到 <body>：data/http 走 background-image，渐变走 background */
export function applyBackground() {
  const bg = effectiveBg();
  const body = document.body;
  if (bg.startsWith('data:') || /^https?:/i.test(bg)) {
    body.className = 'has-bg';
    body.style.background = '';
    body.style.backgroundImage = `url("${bg}")`;
  } else {
    body.className = '';
    body.style.backgroundImage = '';
    body.style.background = bg;
  }
}

/* ---------- 公开展示清单 ----------
 * value 是文件 id 数组，存在 settings 表，游客可读、只有管理员能改。
 */
export function featuredIds() {
  return Array.isArray(state.settings.featured) ? state.settings.featured : [];
}

export function isFeatured(fileId) {
  const file = state.files.find((f) => f.id === fileId);
  /* 升级后：数据库列说了算 */
  if (file && file.isPublic !== undefined) return file.isPublic === true;
  /* 未升级：退回旧清单 */
  return featuredIds().includes(fileId);
}

export async function setFeatured(fileId, on) {
  if (!canFeatureFile(state.session)) throw new Error('仅管理员可设置对外展示');
  const id = String(fileId || '');
  if (!id) throw new Error('文件不存在');

  const file = state.files.find((f) => f.id === id);
  /* 升级后：写 files.is_public，RLS 才会真正拦住游客 */
  if (file && file.isPublic !== undefined) {
    await fileRepo.setPublic(id, on);
    setFiles(state.files.map((f) => (f.id === id ? { ...f, isPublic: !!on } : f)));
    return;
  }

  const current = featuredIds();
  const next = on
    ? (current.includes(id) ? current : [...current, id])
    : current.filter((x) => x !== id);
  if (next.length === current.length && on === current.includes(id)) return current;

  await settingsRepo.save(SETTINGS_KEYS.featured, next);
  setSettings({ ...state.settings, featured: next });
  return next;
}

/* ---------- 自定义导航 ---------- */
export async function addNavLink(link) {
  if (state.session?.role !== 'super') throw new Error('仅超级管理员可修改导航');
  const next = [...(state.settings.navLinks || []), link];
  await settingsRepo.save('nav_links', next);
  setSettings({ ...state.settings, navLinks: next });
}

export async function removeNavLink(index) {
  if (state.session?.role !== 'super') throw new Error('仅超级管理员可修改导航');
  const next = [...(state.settings.navLinks || [])];
  next.splice(index, 1);
  await settingsRepo.save('nav_links', next);
  setSettings({ ...state.settings, navLinks: next });
}

/* ---------- 背景图压缩 ---------- */
/**
 * 读取用户选的图片，必要时压缩后回调（保持 service 不直接操作 DOM 事件）。
 * @returns {Promise<{dataUrl:string,width:number,height:number,compressed:boolean}>}
 */
export function readBackgroundImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('请选择图片文件');
  if (file.size > LIMITS.maxBgSize) throw new Error('背景图需小于 15MB');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解码失败，请更换图片'));
      img.onload = () => {
        const skipResize = img.width <= LIMITS.bgMaxWidth && file.size < LIMITS.bgSkipBytes;
        if (skipResize) {
          resolve({ dataUrl: event.target.result, width: img.width, height: img.height, compressed: false });
          return;
        }
        let width = img.width;
        let height = img.height;
        if (width > LIMITS.bgMaxWidth) {
          height = Math.round((height * LIMITS.bgMaxWidth) / width);
          width = LIMITS.bgMaxWidth;
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve({
            dataUrl: canvas.toDataURL('image/jpeg', 0.85),
            width,
            height,
            compressed: true
          });
        } catch (err) {
          reject(new Error('图片压缩失败：' + err.message));
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}