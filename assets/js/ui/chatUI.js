/* ============================================================
   ui/chatUI.js · 聊天界面（微信/QQ 风）
   ------------------------------------------------------------
   自己消息靠右、蓝色气泡；他人靠左、灰色气泡；头像取昵称首字。
   数据收发与实时订阅在 chatService，本层只负责渲染与事件。
   ============================================================ */

import { $, escapeHtml } from '../utils.js';
import { state } from '../core/store.js';
import * as chatService from '../services/chatService.js';
import { isAdmin, isSuper } from '../services/permission.js';
import * as avatarService from '../services/avatarService.js';
import { toast } from './toast.js';

const AVATAR_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'];

function colorOf(name) {
  let h = 0;
  for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function clock(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toTimeString().slice(0, 5);
}

function isMine(row) {
  const s = state.session;
  if (!s) return false;
  return row.sender_id === s.uid || row.sender === s.username;
}

/** 删除权限：本人可删自己；超管可删所有人；管理员只能删普通用户，不能删超管 */
function canDelete(row) {
  const s = state.session;
  if (!s) return false;
  if (row.sender_id === s.uid) return true;
  if (isSuper(s)) return true;
  if (isAdmin(s)) {
    const target = state.users.find((u) => u.uid === row.sender_id);
    return target ? target.role !== 'super' : true;
  }
  return false;
}

function render() {
  const box = $('#chat-messages');
  if (!box) return;
  const list = chatService.listMessages().filter((r) => String(r.content || '').trim().length > 0);

  if (!list.length) {
    box.innerHTML = '<div class="chat-empty"><i class="fa fa-comments-o mb-2 block text-2xl opacity-50"></i>还没有消息，来说第一句吧</div>';
    return;
  }

  box.innerHTML = list
    .map((row) => {
      const mine = isMine(row);
      const delAllowed = canDelete(row);
      const name = row.sender || '匿名';
      const fallback = escapeHtml(name.slice(0, 1).toUpperCase());
      const color = colorOf(name);
      const avatarUrl = avatarService.getAvatarUrl(row.sender_id);
      const avatarImg = avatarUrl
        ? `<img class="chat-avatar-img" src="${avatarUrl}" alt="" onerror="this.remove()">`
        : '';
      const del = delAllowed && row.id
        ? `<button class="chat-del" data-del="${escapeHtml(row.id)}"><i class="fa fa-trash-o"></i> 删除</button>`
        : '';
      return `<div class="chat-row${mine ? ' mine' : ''}">
        <div class="chat-avatar" style="background:${color}">${fallback}${avatarImg}</div>
        <div class="chat-main">
          <div class="chat-meta"><span>${escapeHtml(name)}</span><span>${escapeHtml(clock(row.created_at))}</span></div>
          <div class="chat-bubble">${escapeHtml(row.content)}</div>
          ${del}
        </div>
      </div>`;
    })
    .join('');

  box.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await chatService.removeMessage(btn.dataset.del);
        toast('消息已删除', 'ok');
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  });

  box.scrollTop = box.scrollHeight;
}

async function send() {
  const input = $('#chat-input');
  if (!input) return;
  const text = input.value;
  if (!text.trim()) return;
  try {
    await chatService.send(text);
    input.value = '';
  } catch (err) {
    toast(err.message, 'err');
  }
}

export function initChatUI() {
  const sendBtn = $('#btn-chat-send');
  const input = $('#chat-input');
  if (sendBtn) sendBtn.addEventListener('click', send);
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });

  chatService.onChange(render);
  chatService.subscribe();
  chatService.pull().then(render).catch(() => render());
}

export function renderChatView() {
  chatService.pull().then(render).catch(() => render());
}
