/* ============================================================
   ui/iconCarousel.js · 顶栏图标轮播
   ------------------------------------------------------------
   从 Storage 的 avatars/pics 读取图片列表，定时随机切换。
   加载失败一律静默降级为内置图标，不影响主流程。
   ============================================================ */

import { $ } from '../utils.js';
import { SUPABASE, TIMING } from '../config.js';
import { db } from '../data/client.js';

const BUCKET = SUPABASE.buckets.icons;
const FOLDER = SUPABASE.iconFolder;

let files = [];
let currentIndex = -1;
let timer = null;
let locked = false;

function publicUrl(name) {
  const { data } = db.storage.from(BUCKET).getPublicUrl(`${FOLDER}/${name}`);
  return data?.publicUrl || '';
}

async function loadList() {
  try {
    const { data, error } = await db.storage.from(BUCKET).list(FOLDER, { limit: 500 });
    if (error) throw error;
    files = (data || [])
      .filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f.name || ''))
      .map((f) => f.name)
      .sort();
    if (files.length && !timer) timer = setInterval(rotate, TIMING.iconRotate);
    return files.length;
  } catch (err) {
    console.warn('[iconCarousel] 图标列表读取失败:', err.message);
    return 0;
  }
}

function pickRandom(exclude) {
  if (!files.length) return -1;
  if (files.length === 1) return 0;
  let index = Math.floor(Math.random() * files.length);
  while (index === exclude) index = Math.floor(Math.random() * files.length);
  return index;
}

function switchTo(index) {
  if (index < 0 || index >= files.length) return;
  const img = $('#nav-icon-img');
  if (!img) return;

  const url = `${publicUrl(files[index])}?t=${Date.now()}`;
  const probe = new Image();
  probe.onload = () => {
    currentIndex = index;
    img.style.opacity = '0';
    setTimeout(() => {
      img.src = url;
      img.style.opacity = '1';
    }, 200);
  };
  probe.onerror = () => console.warn('[iconCarousel] 图标加载失败:', files[index]);
  probe.src = url;
}

function rotate() {
  if (files.length) switchTo(pickRandom(currentIndex));
}

export function initIconCarousel() {
  const wrap = $('#nav-icon-wrap');
  wrap?.addEventListener('click', () => {
    if (locked) return;
    locked = true;
    switchTo(pickRandom(currentIndex));
    setTimeout(() => (locked = false), 400);
  });

  loadList().then((count) => {
    if (count) switchTo(pickRandom(currentIndex));
  });

  setInterval(async () => {
    const count = await loadList();
    if (count) switchTo(pickRandom(currentIndex));
  }, TIMING.iconRefresh);
}