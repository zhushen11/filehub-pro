/* ============================================================
   pet/petEngine.js · 桌宠状态机（纯逻辑，不碰 DOM）
   ------------------------------------------------------------
   只负责“宠物此刻是什么情绪、要不要说话、什么时候睡觉”，
   具体怎么画由 petUI 决定、说什么由 petAssistant 决定。
   依赖方向：petUI → petAssistant → petEngine → config
   ============================================================ */

export const PET_MODE = {
  IDLE: 'idle',
  TALK: 'talk',
  DRAG: 'drag',
  SLEEP: 'sleep',
  ALERT: 'alert',
  DANCE: 'dance'
};

export const PET_MOOD = { CALM: 'calm', HAPPY: 'happy', WORRIED: 'worried' };

export function createPetEngine(options = {}) {
  const cfg = {
    talkHoldMs: 6000,
    danceHoldMs: 3800,
    sleepAfterMs: 90000,
    alertHoldMs: 1400,
    ...options
  };

  const listeners = new Set();
  const state = {
    mode: PET_MODE.IDLE,
    mood: PET_MOOD.CALM,
    speech: null,
    pokes: 0,
    modeSince: Date.now(),
    lastInput: Date.now()
  };

  let speechTimer = null;
  let modeTimer = null;

  function emit(type, payload) {
    listeners.forEach((fn) => {
      try {
        fn({ type, state, payload });
      } catch (err) {
        console.error('[petEngine] 监听器异常:', err);
      }
    });
  }

  function clearTimers() {
    if (speechTimer) clearTimeout(speechTimer);
    if (modeTimer) clearTimeout(modeTimer);
    speechTimer = null;
    modeTimer = null;
  }

  function setMode(mode, holdMs) {
    if (state.mode !== mode) {
      state.mode = mode;
      state.modeSince = Date.now();
      emit('mode', mode);
    }
    if (modeTimer) clearTimeout(modeTimer);
    modeTimer = null;
    if (holdMs) {
      modeTimer = setTimeout(() => {
        if (state.mode === mode) setMode(PET_MODE.IDLE);
      }, holdMs);
    }
  }

  function say(text, holdMs = cfg.talkHoldMs) {
    if (!text) return;
    state.speech = text;
    state.lastInput = Date.now();
    emit('speech', text);
    if (state.mode !== PET_MODE.DRAG && state.mode !== PET_MODE.DANCE) setMode(PET_MODE.TALK, holdMs + 400);
    if (speechTimer) clearTimeout(speechTimer);
    speechTimer = setTimeout(() => {
      state.speech = null;
      emit('speech', null);
    }, holdMs);
  }

  function poke() {
    state.pokes += 1;
    state.lastInput = Date.now();
    state.mood = PET_MOOD.HAPPY;
    emit('poke', state.pokes);
    setMode(PET_MODE.TALK, 900);
    setTimeout(() => {
      if (state.mood === PET_MOOD.HAPPY) state.mood = PET_MOOD.CALM;
    }, 1600);
  }

  /** 跳一段舞：逐帧播放交给视图层（雪碧图），这里只管什么时候跳、跳多久、说什么 */
  function dance(text) {
    state.lastInput = Date.now();
    state.mood = PET_MOOD.HAPPY;
    setMode(PET_MODE.DANCE, cfg.danceHoldMs);
    if (text) say(text, 4000);
    setTimeout(() => {
      if (state.mood === PET_MOOD.HAPPY) state.mood = PET_MOOD.CALM;
    }, cfg.danceHoldMs);
  }

  function alert(text) {
    state.mood = PET_MOOD.WORRIED;
    setMode(PET_MODE.ALERT, cfg.alertHoldMs);
    if (text) say(text, cfg.talkHoldMs);
    setTimeout(() => {
      if (state.mood === PET_MOOD.WORRIED) state.mood = PET_MOOD.CALM;
    }, cfg.alertHoldMs + 600);
  }

  function wake() {
    state.lastInput = Date.now();
    if (state.mode === PET_MODE.SLEEP) setMode(PET_MODE.IDLE);
  }

  function dragStart() {
    state.lastInput = Date.now();
    setMode(PET_MODE.DRAG);
  }

  function dragEnd() {
    state.lastInput = Date.now();
    setMode(PET_MODE.IDLE);
  }

  /** 定期调用（由 UI 的 rAF/interval 驱动），负责“待久了就睡” */
  function tick(now = Date.now()) {
    if (state.mode === PET_MODE.DRAG) return;
    const idle = now - state.lastInput;
    if (idle > cfg.sleepAfterMs && state.mode !== PET_MODE.SLEEP) {
      if (state.speech) return; // 正在说话就先不睡
      setMode(PET_MODE.SLEEP);
    }
  }

  function on(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function destroy() {
    clearTimers();
    listeners.clear();
  }

  return { state, on, say, poke, dance, alert, wake, dragStart, dragEnd, tick, destroy, config: cfg };
}