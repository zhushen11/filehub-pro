/* ============================================================
   ui/chatUI.js · 聊天（前端占位）
   ------------------------------------------------------------
   当前消息仅保存在本机；后端 messages 表与实时收发接入后，
   把 sendMessage 改成落库 + Realtime 订阅即可，界面结构不用动。
   ============================================================ */

import { $, escapeHtml, formatClock } from '../utils.js';
import { state } from '../core/store.js';
import { toast } from './toast.js';

/* 本地消息缓冲：{ from: 'me' | 'system', text, time } */
const messages = [
  { from: 'system', text: '欢迎来到聊天窗口，消息同步功能接入中。', time: formatClock() }
];

function renderChat() {
  const box = $('#chat-messages');
  if (!box) return;
  box.innerHTML = messages
    .map((m) => {
      const mine = m.from === 'me';
      const align = mine ? 'justify-end' : 'justify-start';
      const bubble = mine
        ? 'bg-indigo-500/80 text-white'
        : 'bg-white/10 text-slate-200';
      return `<div class="flex ${align}">
        <div class="max-w-[70%] ${bubble} rounded-2xl px-4 py-2.5">
          <div class="text-[10px] opacity-70 mb-0.5">${escapeHtml(mine ? state.session?.username || '我' : '系统')} · ${escapeHtml(m.time)}</div>
          <div class="text-sm whitespace-pre-wrap break-words">${escapeHtml(m.text)}</div>
        </div>
      </div>`;
    })
    .join('');
  box.scrollTop = box.scrollHeight;
}

function sendMessage() {
  const input = $('#chat-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  messages.push({ from: 'me', text, time: formatClock() });
  input.value = '';
  renderChat();
  toast('聊天记录接口接入中，消息仅保存在本机', 'info');
}

export function initChatUI() {
  const sendBtn = $('#btn-chat-send');
  const input = $('#chat-input');
  if (sendBtn) sendBtn.addEventListener('click', sendMessage);
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  }
  renderChat();
}

export function renderChatView() {
  renderChat();
}
