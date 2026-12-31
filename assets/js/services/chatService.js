/* ============================================================
   services/chatService.js · 聊天业务
   ------------------------------------------------------------
   1. 首次进入拉取最近 10 条；
   2. 发送落库后本地乐观追加；
   3. Realtime 订阅他人新消息，自己发的回声按内容合并去重；
   4. 本地缓冲同样只留最新 10 条，与后端触发器保持一致。
   ============================================================ */

import * as messageRepo from '../data/messageRepo.js';
import { state } from '../core/store.js';
import { LIMITS } from '../config.js';

let messages = [];
let unsubscribe = null;
const listeners = new Set();

function emitChange() {
  listeners.forEach((fn) => fn(messages));
}

function trimLocal() {
  if (messages.length > LIMITS.chatLimit) {
    messages.splice(0, messages.length - LIMITS.chatLimit);
  }
}

export function listMessages() {
  return messages;
}

/** 过滤掉内容为空的脏行（实时回填/异常 payload 可能带空行） */
function isValid(row) {
  return !!row && String(row.content || '').trim().length > 0;
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 拉取历史消息 */
export async function pull() {
  messages = (await messageRepo.recent(LIMITS.chatLimit)).filter(isValid);
  emitChange();
  return messages;
}

/** 发送一条消息 */
export async function send(text) {
  const session = state.session;
  if (!session) throw new Error('请先登录后再发言');
  const content = String(text || '').trim();
  if (!content) return;

  await messageRepo.insert({
    sender: session.username,
    senderId: session.uid,
    content
  });

  /* 乐观追加：本地先显示，回声到达后用库里记录替换 */
  messages.push({
    id: null,
    sender: session.username,
    sender_id: session.uid,
    content,
    created_at: new Date().toISOString()
  });
  trimLocal();
  emitChange();
}

/** 合并实时推送来的新消息 */
function handleIncoming(row) {
  if (!isValid(row)) return;
  const mine = state.session && row.sender_id === state.session.uid;
  if (mine) {
    const idx = messages.findIndex(
      (m) => m.content === row.content && m.sender === row.sender
    );
    if (idx >= 0) {
      messages[idx] = row; // 用库记录补上 id / 真实时间
      emitChange();
      return;
    }
  }
  messages.push(row);
  trimLocal();
  emitChange();
}

/** 订阅实时新消息；返回取消订阅函数 */
export function subscribe() {
  if (unsubscribe) return unsubscribe;
  unsubscribe = messageRepo.subscribe(handleIncoming);
  return unsubscribe;
}

/** 删除一条消息（本人或管理员） */
export async function removeMessage(id) {
  await messageRepo.remove(id);
  messages = messages.filter((m) => m.id !== id);
  emitChange();
}
