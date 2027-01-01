// assets/js/config.js
var APP = {
  name: "FileHub Pro",
  version: "4.0.0",
  build: "2025-12"
};
var SUPABASE = {
  url: "https://cwkkcmtxxcecrehhhqax.supabase.co",
  // publishable key 可公开；真正的安全边界靠 RLS（见 supabase/init-new.sql）
  key: "sb_publishable_aNIugzG6ex1wg_MAmmTxkA_F8ND0S_A",
  tables: { users: "users", files: "files", settings: "settings", logs: "logs", presence: "presence", profiles: "profiles", messages: "messages" },
  // image=用户图片桶 yftop；doc=用户文档桶 yftxt；icons=系统图标桶 xttop；pet=桌宠素材桶 jbotai
  buckets: { image: "yftop", doc: "yftxt", icons: "xttop", pet: "jbotai" },
  iconFolder: "pics",
  // 用户头像存 xttop/toxiang/（系统目录，界面备注“用户头像”），文件名用账号 uid
  avatarBucketKey: "icons",
  avatarFolder: "toxiang",
  avatarSize: 256,
  // 超管专属「服务器文件夹」面板可见的桶（key 对应 buckets）
  serverBuckets: [
    { key: "image", name: "yftop \xB7 \u7528\u6237\u56FE\u7247" },
    { key: "doc", name: "yftxt \xB7 \u7528\u6237\u6587\u6863" },
    { key: "icons", name: "xttop \xB7 \u7CFB\u7EDF\u56FE\u6807" },
    { key: "pet", name: "jbotai \xB7 \u684C\u5BA0\u7D20\u6750" }
  ]
};
var AUTH = {
  password: true,
  // 账号密码（内部邮箱映射）
  phonePassword: true,
  // 手机号 + 密码（内部邮箱映射，无需短信）
  phoneOtp: false,
  // 手机号 + 短信验证码：需先在 Supabase 绑定短信服务商，默认关
  emailOtp: true,
  // 邮箱验证码，QQ 邮箱同样可用（Supabase Auth）
  github: true,
  // GitHub OAuth（Supabase Auth）
  methodLabels: { password: "\u8D26\u53F7\u5BC6\u7801", phone: "\u624B\u673A\u53F7", email: "\u90AE\u7BB1", github: "GitHub" },
  otpCooldownMs: 60 * 1e3,
  // 重发验证码的冷却时间
  otpLength: 8,
  phoneDefaultRegion: "+86",
  // 中国大陆号码，登录时自动补区号
  /* 用户名/手机号不是邮箱，映射到这两个内部域名下（不会真的发信） */
  accountDomain: "acct.filehub.app",
  phoneDomain: "phone.filehub.app",
  emailSuffixHint: "\u652F\u6301 QQ \u90AE\u7BB1 / 163 / Gmail \u7B49\u4EFB\u610F\u90AE\u7BB1",
  profileFallbackRole: "user"
  // 未建 profiles 表或没有记录时的默认角色
};
var LIMITS = {
  maxFileSize: 500 * 1024 * 1024,
  // 单文件上限
  directDownload: 50 * 1024 * 1024,
  // 超过则改用新窗口直链
  maxBgSize: 15 * 1024 * 1024,
  // 背景图原始大小上限
  bgMaxWidth: 1920,
  // 背景图压缩后最大宽度
  bgSkipBytes: 300 * 1024,
  // 小于此体积且宽度达标则不重编码
  textPreviewBytes: 1024 * 1024,
  // 文本在线预览上限
  textPreviewChars: 5e4,
  // 文本预览截断字符数
  storageQuota: 1024 * 1024 * 1024,
  // 仪表盘按 1GB 估算占用
  logBuffer: 120,
  // 前端日志环形缓冲
  logRetentionMs: 30 * 60 * 1e3,
  // 日志只保留最近 30 分钟（后端触发器同步淘汰）
  chatLimit: 10,
  // 聊天只保留最新 10 条（后端触发器同步淘汰）
  presenceTtlMs: 2 * 60 * 1e3
  // 在线判定窗口
};
var TIMING = {
  sync: 15e3,
  // 全量同步
  ping: 5e3,
  // 延迟探测（仅仪表盘可见时）
  uptime: 1e3,
  // 运行时长
  chart: 5e3,
  // 图表采样
  presence: 3e4,
  // 在线心跳
  iconRotate: 6e4,
  // 图标轮换
  iconRefresh: 5 * 60 * 1e3,
  logPurge: 30 * 60 * 1e3,
  // 实时日志自动清理：每半小时一次
  logPull: 2e4,
  // 日志周期回拉兜底：每 20 秒对齐一次
  requestTimeout: 8e3
};
var STORAGE_KEYS = {
  session: "filehub_session_v4",
  visitor: "fh_vid",
  pet: "filehub_pet_pos",
  petHidden: "filehub_pet_hidden",
  userBg: "filehub_bg_"
  // + username
};
var PET = {
  enabled: true,
  talkHoldMs: 6e3,
  // 一句话停留时长
  talkEveryMs: 45e3,
  // 待机主动搭话间隔
  sleepAfterMs: 9e4,
  // 无交互多久进入睡眠
  panelRefreshMs: 8e3,
  // 面板打开时的刷新节奏
  // 单张透明立绘（新角色）；呼吸/浮动/弹跳等动态由 CSS 近似实现，无逐帧动作素材
  anim: {
    idle: "assets/img/pet/char.png?v=4.3.7",
    // 待机主立绘
    drag: "assets/img/pet/char.png?v=4.3.7",
    // 被抓起（同立绘，CSS 倾斜）
    sleep: "assets/img/pet/char.png?v=4.3.7",
    // 睡觉（同立绘，CSS 压暗）
    clicks: [],
    // 无点击差分帧，回应走 CSS 弹跳
    clickHoldMs: 900,
    // 点击回应停留时长
    fallback: "assets/img/pet/char.png?v=4.3.7"
    // 素材加载失败时的静态立绘
  }
};
var TYPE_EXT = {
  image: ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg", "ico"],
  video: ["mp4", "mov", "avi", "mkv", "webm", "flv", "m4v"],
  text: ["txt", "md", "csv", "json", "log", "html", "css", "js", "xml"],
  doc: ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"]
};
var TYPE_ICON = {
  image: "fa-file-image-o",
  video: "fa-file-video-o",
  text: "fa-file-text-o",
  doc: "fa-file-text-o",
  other: "fa-file-o"
};
var TYPE_COLOR = {
  image: "text-sky-400",
  video: "text-violet-400",
  text: "text-emerald-400",
  doc: "text-orange-400",
  other: "text-slate-400"
};
var TYPE_LABEL = {
  image: "\u56FE\u7247",
  video: "\u89C6\u9891",
  text: "\u6587\u672C",
  doc: "\u6587\u6863",
  other: "\u5176\u4ED6"
};
var ROLE = { SUPER: "super", ADMIN: "admin", USER: "user" };
var SETTINGS_KEYS = {
  featured: "featured_files",
  navLinks: "nav_links",
  globalBg: "global_bg"
};
var VIEWS = ["files", "dashboard", "chat", "settings", "admin", "users", "navs", "server"];
var PRESET_BGS = [
  { name: "\u6DF1\u9083\u84DD\u7D2B", css: "linear-gradient(135deg,#0f172a,#1e1b4b 50%,#312e81)" },
  { name: "\u6697\u591C\u7D2B", css: "linear-gradient(135deg,#0b0f1a,#2e1065 55%,#4c1d95)" },
  { name: "\u9752\u7EFF\u68EE\u6797", css: "linear-gradient(135deg,#0f172a,#064e3b 55%,#065f46)" },
  { name: "\u6697\u7EA2\u665A\u971E", css: "linear-gradient(135deg,#1c1917,#7f1d1d 55%,#9f1239)" },
  { name: "\u6DF1\u6D77\u84DD", css: "linear-gradient(135deg,#082f49,#1e3a8a 55%,#155e75)" },
  { name: "\u77F3\u58A8\u7070", css: "linear-gradient(135deg,#111827,#1f2937 50%,#334155)" }
];
var NAV_PRESET = [];

// assets/js/utils.js
var $ = (sel, root2 = document) => root2.querySelector(sel);
var $$ = (sel, root2 = document) => Array.from(root2.querySelectorAll(sel));
var ESCAPE_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPE_MAP[c]);
}
function formatSize(bytes) {
  const b = Number(bytes) || 0;
  if (b <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
  return (b / Math.pow(1024, i)).toFixed(i ? 2 : 0) + " " + units[i];
}
function formatDuration(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1e3));
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor(total % 3600 / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}
function formatTimestamp(iso) {
  if (!iso) return "";
  return String(iso).slice(0, 19).replace("T", " ");
}
function formatClock(date = /* @__PURE__ */ new Date()) {
  return date.toLocaleTimeString();
}
function extOf(name) {
  const idx = String(name || "").lastIndexOf(".");
  return idx < 0 ? "" : String(name).slice(idx + 1).toLowerCase();
}
function fileKindOf(name) {
  const ext = extOf(name);
  for (const kind of Object.keys(TYPE_EXT)) {
    if (TYPE_EXT[kind].includes(ext)) return kind;
  }
  return "other";
}
var ACCOUNT_RE = /^[\u4e00-\u9fa5A-Za-z0-9_]{3,20}$/;
var PASSWORD_RE = /^[A-Za-z0-9]{6,64}$/;
var is = {
  username: (v) => ACCOUNT_RE.test(v),
  password: (v) => typeof v === "string" && PASSWORD_RE.test(v),
  url: (v) => /^(https?:\/\/|\/|[\w-]+\.html?$|#)/i.test(v)
};
function normalizePhoneAccount(input) {
  let raw = String(input || "").replace(/[\s\-()]/g, "");
  if (raw.startsWith("+86")) raw = raw.slice(3);
  else if (raw.startsWith("0086")) raw = raw.slice(4);
  else if (raw.startsWith("86") && raw.length === 13) raw = raw.slice(2);
  return raw;
}
function isAsciiAccount(name) {
  return /^[a-z0-9._-]{3,20}$/i.test(String(name || ""));
}
function toAccountEmail(input) {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (raw.includes("@")) return raw.toLowerCase();
  const phone = normalizePhoneAccount(raw);
  if (/^1[3-9]\d{9}$/.test(phone)) return `${phone}@${AUTH.phoneDomain}`;
  if (isAsciiAccount(raw)) return `${raw.toLowerCase()}@${AUTH.accountDomain}`;
  return `u${hashPassword("fh:" + raw)}@${AUTH.accountDomain}`;
}
function hashPassword(str) {
  let h1 = 3735928559;
  let h2 = 1103547991;
  const text = String(str ?? "");
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}
function debounce(fn, ms = 300) {
  let timer2 = null;
  return function debounced(...args) {
    clearTimeout(timer2);
    timer2 = setTimeout(() => fn.apply(this, args), ms);
  };
}
function withTimeout(promise, ms, message = "\u8BF7\u6C42\u8D85\u65F6") {
  let timer2;
  const guard = new Promise((_, reject) => {
    timer2 = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer2));
}
function buildObjectPath(file) {
  const safeName = String(file.name || "file").replace(/[/\\]/g, "_");
  const random = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${random}_${safeName}`;
}
function encodePath(path) {
  return String(path).split("/").map(encodeURIComponent).join("/");
}

// assets/js/core/store.js
var listeners = /* @__PURE__ */ new Map();
var signatures = { users: "", files: "", settings: "" };
function sign(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return String(Date.now());
  }
}
var state = {
  /* 会话 */
  session: null,
  /* 刚上传的头像缓存 {uid, dataUrl}，避免同路径 URL 被缓存读到旧图 */
  avatarCache: { uid: "", dataUrl: "" },
  /* 会话级头像破缓存戳；持久版本戳缺失时兜底使用 */
  avatarBust: Date.now(),
  /* 数据快照 */
  users: [],
  files: [],
  settings: { globalBg: "", navLinks: [], featured: [] },
  /* 运行指标 */
  metrics: {
    latency: 0,
    status: "\u6B63\u5728\u8FDE\u63A5\u2026",
    ready: false,
    requests: 0,
    online: 0,
    startedAt: Date.now(),
    lastSyncAt: 0
  },
  /* 界面状态 */
  ui: { view: "files", viewMode: "grid" },
  /* 日志缓冲 */
  logs: []
};
function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, /* @__PURE__ */ new Set());
  listeners.get(event).add(handler);
  return () => off(event, handler);
}
function off(event, handler) {
  const set = listeners.get(event);
  if (set) set.delete(handler);
}
function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  set.forEach((handler) => {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[store] \u4E8B\u4EF6\u5904\u7406\u5931\u8D25: ${event}`, err);
    }
  });
}
function setSession(session) {
  state.session = session;
  emit("session:changed", session);
}
function setUsers(users) {
  state.users = users;
  const sig = sign(users);
  if (sig === signatures.users) return;
  signatures.users = sig;
  emit("users:changed", users);
}
function setFiles(files2) {
  state.files = files2;
  const sig = sign(files2);
  if (sig === signatures.files) return;
  signatures.files = sig;
  emit("files:changed", files2);
}
function setSettings(settings) {
  state.settings = Object.assign({ globalBg: "", navLinks: [], featured: [] }, settings);
  const sig = sign(state.settings);
  if (sig === signatures.settings) return;
  signatures.settings = sig;
  emit("settings:changed", state.settings);
}
function patchMetrics(patch) {
  Object.assign(state.metrics, patch);
  emit("metrics:changed", state.metrics);
}
function setView(view) {
  state.ui.view = view;
  emit("view:changed", view);
}
function setViewMode(mode) {
  state.ui.viewMode = mode;
  emit("viewmode:changed", mode);
}
function setLogs(logs) {
  state.logs = logs;
  emit("logs:changed", logs);
}

// assets/js/data/client.js
function createClient() {
  const lib = window.supabase;
  if (!lib || typeof lib.createClient !== "function") {
    throw new Error("Supabase SDK \u672A\u52A0\u8F7D\uFF1A\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216 CDN \u662F\u5426\u53EF\u8BBF\u95EE");
  }
  return lib.createClient(SUPABASE.url, SUPABASE.key, {
    /* GitHub OAuth 回跳、验证码登录都要靠 SDK 保存会话，故开启持久化 */
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}
var db = createClient();
function countRequest(n = 1) {
  state.metrics.requests += n;
}
function unwrap(result, label = "\u63A5\u53E3\u8C03\u7528\u5931\u8D25") {
  const { data, error } = result || {};
  if (error) {
    const err = new Error(`${label}\uFF1A${error.message || error}`);
    err.cause = error;
    throw err;
  }
  return data;
}
var T = SUPABASE.tables;
var BUCKET = SUPABASE.buckets;

// assets/js/services/supabaseAuth.js
var DICT = [
  [/phone_provider_disabled|unsupported phone provider|phone.*(not enabled|disabled)/i, "\u624B\u673A\u53F7\u767B\u5F55\u672A\u5F00\u901A\uFF1A\u9700\u8981\u5148\u5728 Supabase \u540E\u53F0\u7ED1\u5B9A\u77ED\u4FE1\u670D\u52A1\u5546"],
  [/sms.*not (configured|enabled)/i, "\u77ED\u4FE1\u670D\u52A1\u672A\u914D\u7F6E\uFF1A\u8BF7\u5148\u5728 Supabase \u540E\u53F0\u7ED1\u5B9A\u77ED\u4FE1\u670D\u52A1\u5546"],
  [/email.*(not enabled|disabled)|email provider/i, "\u90AE\u7BB1\u767B\u5F55\u672A\u5F00\u901A\uFF1A\u8BF7\u5728 Supabase \u540E\u53F0\u5F00\u542F Email \u767B\u5F55"],
  [/unsupported provider|provider is not enabled/i, "\u8BE5\u767B\u5F55\u65B9\u5F0F\u672A\u5728 Supabase \u540E\u53F0\u5F00\u542F\uFF08GitHub \u9700\u8981\u5148\u5728 Auth \u2192 Providers \u91CC\u914D\u7F6E\uFF09"],
  [/rate limit|too many|over_email_send_rate_limit|over_sms_send_rate_limit/i, "\u90AE\u4EF6\u53D1\u9001\u8FBE\u5230\u4E0A\u9650\uFF08\u670D\u52A1\u7AEF\u9650\u6D41\uFF09\uFF0C\u8BF7\u9694\u4E00\u4F1A\u513F\u518D\u8BD5\uFF1B\u6301\u7EED\u53D7\u9650\u9700\u5728 Supabase \u540E\u53F0\u914D\u7F6E\u81EA\u5B9A\u4E49 SMTP \u90AE\u7BB1"],
  [/token has expired|invalid.*(otp|token)|otp_expired/i, "\u9A8C\u8BC1\u7801\u9519\u8BEF\u6216\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6"],
  [/redirect(_uri| url)?/i, "\u56DE\u8DF3\u5730\u5740\u672A\u6388\u6743\uFF1A\u8BF7\u628A\u672C\u7AD9\u57DF\u540D\u52A0\u5165 Supabase \u7684 Redirect URLs"],
  [/invalid login credentials/i, "\u8D26\u53F7\u6216\u5BC6\u7801\u9519\u8BEF"],
  [/email not confirmed/i, "\u8D26\u53F7\u8FD8\u6CA1\u786E\u8BA4\u90AE\u7BB1\u3002\u8BF7\u5728 Supabase \u540E\u53F0\u5173\u95ED Confirm email\uFF0C\u6216\u6539\u7528\u90AE\u7BB1\u9A8C\u8BC1\u7801\u767B\u5F55"],
  [/error sending (confirmation|email)|smtp|mailer/i, "\u6CE8\u518C\u9700\u8981\u90AE\u4EF6\u786E\u8BA4\uFF0C\u4F46\u786E\u8BA4\u4FE1\u53D1\u4E0D\u51FA\u53BB\u3002\u8BF7\u5230 Supabase \u2192 Authentication \u2192 Sign In / Providers \u2192 Email \u5173\u95ED Confirm email \u540E\u518D\u8BD5"],
  [/user already registered/i, "\u8BE5\u90AE\u7BB1\u5DF2\u6CE8\u518C"],
  [/password should be at least/i, "\u5BC6\u7801\u957F\u5EA6\u4E0D\u8DB3"],
  [/signups? not allowed/i, "\u5F53\u524D\u9879\u76EE\u5173\u95ED\u4E86\u6CE8\u518C\uFF0C\u8BF7\u5728 Supabase \u540E\u53F0\u6253\u5F00"],
  [/network|fetch failed|failed to fetch/i, "\u7F51\u7EDC\u5F02\u5E38\uFF1A\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5"]
];
function translate(err) {
  const raw = String(err?.message || err || "\u672A\u77E5\u9519\u8BEF");
  for (const [re, msg] of DICT) if (re.test(raw)) return msg;
  return raw;
}
function fail(err, label) {
  const e = new Error(translate(err));
  e.cause = err;
  e.label = label;
  return e;
}
async function currentSession() {
  const { data } = await db.auth.getSession();
  return data?.session || null;
}
function onAuthStateChange(handler) {
  const { data } = db.auth.onAuthStateChange((event, session) => handler(event, session));
  return () => data?.subscription?.unsubscribe?.();
}
async function signOut() {
  try {
    await db.auth.signOut();
  } catch {
  }
}
async function sendEmailOtp(email) {
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true }
  });
  if (error) throw fail(error, "\u53D1\u9001\u90AE\u7BB1\u9A8C\u8BC1\u7801");
}
async function verifyEmailOtp(email, token) {
  const { data, error } = await db.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw fail(error, "\u6821\u9A8C\u90AE\u7BB1\u9A8C\u8BC1\u7801");
  return data?.session || null;
}
async function signInPassword(email, password) {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw fail(error, "\u5BC6\u7801\u767B\u5F55");
  return data?.session || null;
}
async function updatePassword(newPassword) {
  const { error } = await db.auth.updateUser({ password: newPassword });
  if (error) throw fail(error, "\u4FEE\u6539\u5BC6\u7801");
}
async function updateUserMetadata(data) {
  const { error } = await db.auth.updateUser({ data });
  if (error) throw fail(error, "\u66F4\u65B0\u8D44\u6599");
}

// assets/js/data/profileRepo.js
var NEED_SQL = "\u8BE5\u529F\u80FD\u9700\u8981\u5148\u5728 Supabase \u6267\u884C\u5347\u7EA7\u811A\u672C upgrade-auth-rls.sql";
async function findByAuthId(id) {
  if (!id) return null;
  try {
    const data = await unwrap(
      await db.from(T.profiles).select("id,email,phone,display_name,role,created_at").eq("id", id).maybeSingle(),
      "\u8BFB\u53D6\u7528\u6237\u6863\u6848\u5931\u8D25"
    );
    return data || null;
  } catch (err) {
    const code = err?.cause?.code || "";
    if (code === "42P01" || /does not exist|schema cache/i.test(err.message)) return null;
    console.warn("[profileRepo] \u8BFB\u53D6\u6863\u6848\u5931\u8D25:", err.message);
    return null;
  }
}
function roleOf(profile, fallback) {
  const role = profile?.role;
  if (role === "super" || role === "admin" || role === "user") return role;
  return fallback;
}
function fmtDate(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "\u2014";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function mapRow(p) {
  const nick = (p?.display_name || "").trim();
  const fromEmail = String(p?.email || "").split("@")[0];
  return {
    uid: p.id,
    username: nick || fromEmail || "\u672A\u547D\u540D",
    email: p.email || "",
    role: p.role || "user",
    createdAt: fmtDate(p.created_at)
  };
}
async function list() {
  try {
    const data = await unwrap(
      await db.from(T.profiles).select("id,email,display_name,role,created_at").order("created_at", { ascending: true }),
      "\u8BFB\u53D6\u8D26\u53F7\u5217\u8868\u5931\u8D25"
    );
    return (data || []).map(mapRow);
  } catch (err) {
    const code = err?.cause?.code || "";
    if (code === "42P01" || /does not exist|schema cache/i.test(err.message)) return [];
    throw err;
  }
}
async function rpc(fn, args, label) {
  const { error } = await db.rpc(fn, args);
  if (!error) return true;
  const msg = String(error.message || "");
  if (/could not find the function|does not exist|schema cache/i.test(msg)) throw new Error(NEED_SQL);
  if (/只有超级管理员|无权限|not allowed|only/i.test(msg)) throw new Error("\u65E0\u6743\u9650\u6267\u884C\u8BE5\u64CD\u4F5C");
  throw new Error(`${label}\u5931\u8D25\uFF1A${msg}`);
}
async function updateRole(uid, role) {
  if (!uid) throw new Error("\u8D26\u53F7\u4E0D\u5B58\u5728");
  const { error } = await db.from(T.profiles).update({ role }).eq("id", uid);
  if (error) {
    const msg = String(error.message || "");
    if (/row-level security|permission denied/i.test(msg)) throw new Error("\u6570\u636E\u5E93\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF1A\u8BF7\u786E\u8BA4\u5F53\u524D\u8D26\u53F7\u662F\u8D85\u7EA7\u7BA1\u7406\u5458");
    throw new Error("\u8C03\u6574\u89D2\u8272\u5931\u8D25\uFF1A" + msg);
  }
  return true;
}
async function updateOwnDisplayName(uid, displayName2) {
  if (!uid) throw new Error("\u8D26\u53F7\u4E0D\u5B58\u5728");
  const { error } = await db.from(T.profiles).update({ display_name: displayName2 }).eq("id", uid);
  if (error) throw new Error("\u6635\u79F0\u5199\u5165\u5931\u8D25\uFF1A" + String(error.message || ""));
}
async function deleteSelfFresh() {
  try {
    const { error } = await db.rpc("fh_delete_self_fresh", {});
    if (error) {
      const msg = String(error.message || "");
      if (/could not find the function|does not exist|schema cache|function .* not found/i.test(msg)) return false;
      console.warn("[profileRepo] \u6E05\u7406\u534A\u6210\u54C1\u53F7\u5931\u8D25:", msg);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[profileRepo] \u6E05\u7406\u534A\u6210\u54C1\u53F7\u5F02\u5E38:", err.message);
    return false;
  }
}
async function createAdmin(name, password) {
  const email = toAccountEmail(name);
  return rpc("fh_admin_create_user", { p_name: name, p_password: password, p_email: email }, "\u65B0\u589E\u7BA1\u7406\u5458");
}
async function resetPassword(uid, password) {
  return rpc("fh_admin_set_password", { p_uid: uid, p_password: password }, "\u91CD\u7F6E\u5BC6\u7801");
}
async function removeUser(uid) {
  return rpc("fh_admin_delete_user", { p_uid: uid }, "\u5220\u9664\u8D26\u53F7");
}
async function callExists(fn, args, label) {
  try {
    const { data, error } = await db.rpc(fn, args);
    if (error) {
      const msg = String(error.message || "");
      if (/could not find the function|does not exist|schema cache|function .* not found/i.test(msg)) return false;
      throw new Error(`${label}\u5931\u8D25\uFF1A${msg}`);
    }
    return data === true;
  } catch (err) {
    const code = err?.cause?.code || "";
    if (code === "42P01" || /does not exist|schema cache/i.test(err.message)) return false;
    throw err;
  }
}
async function emailExists(email) {
  return callExists("fh_email_exists", { p_email: String(email || "").trim().toLowerCase() }, "\u6821\u9A8C\u90AE\u7BB1");
}
async function nameExists(name) {
  return callExists("fh_name_exists", { p_name: String(name || "").trim() }, "\u6821\u9A8C\u6635\u79F0");
}
async function registrationTaken(email, name) {
  const [emailTaken, nameTaken] = await Promise.all([emailExists(email), nameExists(name)]);
  return { email: emailTaken, name: nameTaken };
}

// assets/js/services/authService.js
var KEY = STORAGE_KEYS.session;
function persist(session) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
  setSession(session);
}
function restoreSession() {
  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    session = null;
  }
  if (session && (!session.username || !session.role || !session.uid)) session = null;
  setSession(session);
  return session;
}
function currentSession2() {
  return state.session;
}
function displayNameOf(user) {
  const meta = user?.user_metadata || {};
  const nick = meta.user_name || meta.preferred_username || meta.full_name || meta.name;
  if (nick && String(nick).trim()) return String(nick).trim().slice(0, 20);
  if (user?.email) {
    return String(user.email).split("@")[0].slice(0, 20);
  }
  if (user?.phone) return "\u7528\u6237" + String(user.phone).slice(-4);
  return "\u7528\u6237" + String(user?.id || "").slice(0, 4);
}
async function adopt(sbSession, method) {
  const user = sbSession?.user;
  if (!user) throw new Error("\u767B\u5F55\u5931\u8D25\uFF1A\u6CA1\u6709\u62FF\u5230\u7528\u6237\u4FE1\u606F");
  const profile = await findByAuthId(user.id);
  const role = roleOf(profile, AUTH.profileFallbackRole);
  const session = {
    username: (profile?.display_name || "").trim() || displayNameOf(user),
    role,
    method,
    uid: user.id,
    email: user.email || "",
    phone: user.phone || "",
    /* 建档时间：桌宠用它判断"新朋友"还是"老朋友" */
    createdAt: profile?.created_at || ""
  };
  persist(session);
  state.avatarCache = { uid: "", dataUrl: "" };
  emit("auth:login", session);
  return session;
}
async function loginByAccount(account, password, method) {
  const email = toAccountEmail(account);
  if (!email) throw new Error("\u8BF7\u8F93\u5165\u8D26\u53F7");
  if (!password) throw new Error("\u8BF7\u8F93\u5165\u5BC6\u7801");
  if (String(password).length < 6) throw new Error("\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  return adopt(await signInPassword(email, password), method);
}
async function login(username, password) {
  return loginByAccount(username, password, "password");
}
async function sendEmailCode(email, requireQq = false) {
  const value = String(email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) throw new Error("\u8BF7\u8F93\u5165\u6B63\u786E\u7684\u90AE\u7BB1\u5730\u5740");
  if (requireQq && !/@qq\.com$/i.test(value)) throw new Error("\u6CE8\u518C\u8BF7\u4F7F\u7528 QQ \u90AE\u7BB1\uFF08\u540E\u7F00 @qq.com\uFF09");
  if (value.endsWith(`@${AUTH.accountDomain}`) || value.endsWith(`@${AUTH.phoneDomain}`)) {
    throw new Error("\u8BF7\u8F93\u5165\u4F60\u81EA\u5DF1\u7684\u771F\u5B9E\u90AE\u7BB1");
  }
  await sendEmailOtp(value);
  return value;
}
async function checkRegisterEmail(email) {
  const value = String(email || "").trim();
  if (await emailExists(value)) throw new Error("\u8BE5\u90AE\u7BB1\u5DF2\u6CE8\u518C\uFF0C\u8BF7\u76F4\u63A5\u767B\u5F55");
}
async function verifyOwnEmail(email, code) {
  const value = String(email || "").trim();
  const token = String(code || "").trim();
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`\u8BF7\u8F93\u5165 ${AUTH.otpLength} \u4F4D\u6570\u5B57\u9A8C\u8BC1\u7801`);
  const sbSession = await verifyEmailOtp(value, token);
  return adopt(sbSession, "email");
}
async function resetPasswordByEmail(email, code, next, confirm2) {
  const value = String(email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) throw new Error("\u8BF7\u8F93\u5165\u6CE8\u518C\u65F6\u7684\u90AE\u7BB1\u5730\u5740");
  if (!is.password(next)) throw new Error("\u65B0\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  if (next !== confirm2) throw new Error("\u4E24\u6B21\u8F93\u5165\u7684\u65B0\u5BC6\u7801\u4E0D\u4E00\u81F4");
  await verifyOwnEmail(value, code);
  await updatePassword(next);
  emit("auth:password-changed");
}
async function registerWithEmailCode(email, code, nickname, password) {
  const value = String(email || "").trim();
  const token = String(code || "").trim();
  const nick = String(nickname || "").trim();
  const pass = String(password || "").trim();
  if (!is.username(nick)) throw new Error("\u7528\u6237\u540D\u9700 3-20 \u4F4D\uFF0C\u53EF\u7528\u4E2D\u6587 / \u62FC\u97F3\u5B57\u6BCD / \u6570\u5B57 / \u4E0B\u5212\u7EBF");
  if (!/@qq\.com$/i.test(value)) throw new Error("\u6CE8\u518C\u8BF7\u4F7F\u7528 QQ \u90AE\u7BB1\uFF08\u540E\u7F00 @qq.com\uFF09");
  if (!is.password(pass)) throw new Error("\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  if (!new RegExp(`^\\d{${AUTH.otpLength}}$`).test(token)) throw new Error(`\u8BF7\u8F93\u5165 ${AUTH.otpLength} \u4F4D\u6570\u5B57\u9A8C\u8BC1\u7801`);
  const taken = await registrationTaken(value, nick);
  if (taken.email) throw new Error("\u8BE5\u90AE\u7BB1\u5DF2\u6CE8\u518C\uFF0C\u8BF7\u76F4\u63A5\u767B\u5F55");
  if (taken.name) throw new Error("\u8FD9\u4E2A\u6635\u79F0\u5DF2\u88AB\u5360\u7528\uFF0C\u6362\u4E00\u4E2A\u5427");
  const sbSession = await verifyEmailOtp(value, token);
  const user = sbSession?.user;
  if (user) {
    const existing = await findByAuthId(user.id);
    if (existing) {
      await signOut().catch(() => {
      });
      throw new Error("\u8BE5\u90AE\u7BB1\u5DF2\u6CE8\u518C\uFF0C\u8BF7\u76F4\u63A5\u767B\u5F55");
    }
    const cleanupFresh = async () => {
      await deleteSelfFresh().catch(() => {
      });
      await signOut().catch(() => {
      });
    };
    const retry = async (fn) => {
      try {
        return await fn();
      } catch (err) {
        await new Promise((r) => setTimeout(r, 300));
        return await fn();
      }
    };
    try {
      await retry(() => updatePassword(pass));
    } catch (err) {
      await cleanupFresh();
      throw new Error("\u6CE8\u518C\u672A\u5B8C\u6210\uFF08\u5BC6\u7801\u672A\u5199\u5165\uFF09\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u91CD\u8BD5");
    }
    try {
      await retry(() => updateOwnDisplayName(user.id, nick));
    } catch (err) {
      await cleanupFresh();
      throw new Error("\u6CE8\u518C\u672A\u5B8C\u6210\uFF08\u6635\u79F0\u672A\u5199\u5165\uFF09\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u9A8C\u8BC1\u7801\u540E\u91CD\u8BD5");
    }
    await updateUserMetadata({ user_name: nick }).catch(() => {
    });
  }
  return adopt(sbSession, "email");
}
async function restoreSupabaseSession() {
  try {
    const sbSession = await currentSession();
    if (!sbSession?.user) {
      if (state.session) {
        persist(null);
        state.avatarCache = { uid: "", dataUrl: "" };
        emit("auth:logout");
      }
      return null;
    }
    const provider = sbSession.user.app_metadata?.provider;
    const method = provider === "github" ? "github" : "email";
    return await adopt(sbSession, method);
  } catch (err) {
    console.warn("[auth] \u6062\u590D\u4F1A\u8BDD\u5931\u8D25:", err.message);
    return null;
  }
}
var watcherBound = false;
function watchSession() {
  if (watcherBound) return;
  watcherBound = true;
  onAuthStateChange((event, session) => {
    const signedOut = event === "SIGNED_OUT" || event === "INITIAL_SESSION" && !session?.user;
    if (!signedOut || !state.session) return;
    persist(null);
    state.avatarCache = { uid: "", dataUrl: "" };
    emit("auth:logout");
  });
}
async function logout() {
  persist(null);
  state.avatarCache = { uid: "", dataUrl: "" };
  await signOut();
  emit("auth:logout");
}
async function changePassword(oldPassword, newPassword, confirm2) {
  const session = currentSession2();
  if (!session) throw new Error("\u4F1A\u8BDD\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55");
  if (!is.password(newPassword)) throw new Error("\u65B0\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  if (newPassword !== confirm2) throw new Error("\u4E24\u6B21\u8F93\u5165\u7684\u65B0\u5BC6\u7801\u4E0D\u4E00\u81F4");
  if (session.email && session.method !== "github" && session.method !== "email") {
    await signInPassword(session.email, oldPassword);
  }
  await updatePassword(newPassword);
  emit("auth:password-changed");
}
function reconcileSession(profiles = []) {
  const session = currentSession2();
  if (!session || !session.uid) return;
  const mine = profiles.find((p) => p.id === session.uid);
  if (mine && mine.role && mine.role !== session.role) {
    persist({ ...session, role: mine.role });
  }
}

// assets/js/services/permission.js
function roleLabel(role) {
  if (role === ROLE.SUPER) return "\u8D85\u7EA7\u7BA1\u7406\u5458";
  if (role === ROLE.ADMIN) return "\u666E\u901A\u7BA1\u7406\u5458";
  return "\u666E\u901A\u7528\u6237";
}
function roleShort(role) {
  if (role === ROLE.SUPER) return "\xB7 \u8D85\u7EA7\u7BA1\u7406\u5458";
  if (role === ROLE.ADMIN) return "\xB7 \u7BA1\u7406\u5458";
  return "\xB7 \u7528\u6237";
}
function isLoggedIn(session) {
  return !!session;
}
function isSuper(session) {
  return session?.role === ROLE.SUPER;
}
function isAdmin(session) {
  return session?.role === ROLE.ADMIN || isSuper(session);
}
function canDeleteFile(file, session, users = []) {
  if (!session || !file) return false;
  if (isSuper(session)) return true;
  if (file.uploader === session.username) return true;
  if (session.role !== ROLE.ADMIN) return false;
  const owner = users.find((u) => u.username === file.uploader);
  const ownerRole = owner ? owner.role : ROLE.USER;
  return ownerRole === ROLE.USER;
}
function canFeatureFile(session) {
  return isAdmin(session);
}
function canCreateAdmin(session) {
  return isSuper(session);
}
function canResetPassword(targetUser, session) {
  if (!session || !targetUser) return false;
  if (isSuper(session)) return targetUser.role !== ROLE.SUPER;
  if (session.role === ROLE.ADMIN) return targetUser.role === ROLE.USER;
  return false;
}
function canDeleteUser(targetUser, session) {
  if (!session || !targetUser) return false;
  if (targetUser.username === session.username) return false;
  if (targetUser.role === ROLE.SUPER) return false;
  if (isSuper(session)) return true;
  if (session.role === ROLE.ADMIN) return targetUser.role === ROLE.USER;
  return false;
}
function canChangeRole(targetUser, session) {
  if (!session || !targetUser) return false;
  if (!isSuper(session)) return false;
  if (targetUser.username === session.username) return false;
  return targetUser.role !== ROLE.SUPER;
}
function visibleUsers(users, session) {
  if (isSuper(session)) return users;
  if (session?.role === ROLE.ADMIN) return users.filter((u) => u.role === ROLE.USER);
  return [];
}
function canAccessView(view, session) {
  switch (view) {
    case "files":
      return true;
    case "dashboard":
    case "privacy":
    case "settings":
      return isLoggedIn(session);
    case "admin":
      return isAdmin(session);
    case "chat":
      return isLoggedIn(session);
    case "users":
    case "navs":
      return isAdmin(session);
    case "server":
      return isSuper(session);
    default:
      return false;
  }
}

// assets/js/services/userService.js
async function refreshUsers() {
  if (!state.session) {
    setUsers([]);
    return [];
  }
  try {
    const users = await list();
    setUsers(users);
    return users;
  } catch (err) {
    console.warn("[users] \u8BFB\u53D6\u8D26\u53F7\u5217\u8868\u5931\u8D25:", err.message);
    setUsers([]);
    return [];
  }
}
function listVisibleUsers() {
  return visibleUsers(state.users, state.session);
}
function findTarget(username) {
  const target = state.users.find((u) => u.username === username);
  if (!target) throw new Error("\u8D26\u53F7\u4E0D\u5B58\u5728");
  return target;
}
async function createAdmin2(username, password) {
  if (!canCreateAdmin(state.session)) throw new Error("\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u65B0\u589E\u7BA1\u7406\u5458");
  const name = String(username || "").trim();
  if (!is.username(name)) throw new Error("\u8D26\u53F7\u9700 3-20 \u4F4D\uFF0C\u53EF\u7528\u4E2D\u6587 / \u62FC\u97F3\u5B57\u6BCD / \u6570\u5B57 / \u4E0B\u5212\u7EBF");
  if (!is.password(password)) throw new Error("\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  if (state.users.some((u) => u.username.toLowerCase() === name.toLowerCase())) throw new Error("\u8BE5\u8D26\u53F7\u5DF2\u5B58\u5728");
  await createAdmin(name, password);
  await refreshUsers();
  emit("users:created", { username: name });
}
async function resetPassword2(username, newPassword) {
  const target = findTarget(username);
  if (!canResetPassword(target, state.session)) throw new Error("\u65E0\u6743\u9650\u91CD\u7F6E\u8BE5\u8D26\u53F7\u5BC6\u7801");
  if (!is.password(newPassword)) throw new Error("\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  await resetPassword(target.uid, newPassword);
  emit("users:password-reset", { username });
}
async function setRole(username, role) {
  const target = findTarget(username);
  if (role !== ROLE.ADMIN && role !== ROLE.USER) throw new Error("\u89D2\u8272\u53EA\u80FD\u662F\u7BA1\u7406\u5458\u6216\u666E\u901A\u7528\u6237");
  if (!canChangeRole(target, state.session)) throw new Error("\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u8C03\u6574\u89D2\u8272");
  if (target.role === role) return;
  await updateRole(target.uid, role);
  await refreshUsers();
  emit("users:role-changed", { username, role });
}
async function removeUser2(username) {
  const target = findTarget(username);
  if (!canDeleteUser(target, state.session)) throw new Error("\u65E0\u6743\u9650\u5220\u9664\u8BE5\u8D26\u53F7");
  await removeUser(target.uid);
  await refreshUsers();
  emit("users:deleted", { username });
}

// assets/js/data/fileRepo.js
var TABLE = T.files;
function bucketFor(type) {
  return type === "image" ? SUPABASE.buckets.image : SUPABASE.buckets.doc;
}
async function list2() {
  countRequest();
  const rows2 = unwrap(
    await db.from(TABLE).select("*").order("created_at", { ascending: false }),
    "\u6587\u4EF6\u5217\u8868\u52A0\u8F7D\u5931\u8D25"
  ) || [];
  return rows2.map((r) => ({
    id: r.id,
    name: r.name,
    size: Number(r.size) || 0,
    type: r.type || "other",
    uploader: r.uploader || "",
    time: formatTimestamp(r.created_at),
    /* 升级前没有这一列：undefined 时上层回落到 settings 里的旧清单 */
    isPublic: typeof r.is_public === "boolean" ? r.is_public : void 0
  }));
}
async function uploadObject(path, file, type) {
  countRequest();
  const bucket = bucketFor(type);
  unwrap(await db.storage.from(bucket).upload(path, file), `\u4E0A\u4F20\u300C${file.name}\u300D\u5931\u8D25`);
}
async function removeObject(path, type) {
  countRequest();
  const bucket = bucketFor(type);
  unwrap(await db.storage.from(bucket).remove([path]), "\u5220\u9664\u5B58\u50A8\u5BF9\u8C61\u5931\u8D25");
}
async function insert(meta) {
  countRequest();
  unwrap(await db.from(TABLE).insert(meta), "\u5199\u5165\u6587\u4EF6\u8BB0\u5F55\u5931\u8D25");
}
async function setPublic(id, on2) {
  countRequest();
  const { error } = await db.from(TABLE).update({ is_public: !!on2 }).eq("id", id);
  if (error) {
    const msg = String(error.message || "");
    if (/column .* does not exist|schema cache/i.test(msg)) throw new Error("\u9700\u8981\u5148\u5728 Supabase \u6267\u884C\u5347\u7EA7\u811A\u672C upgrade-auth-rls.sql");
    if (/row-level security|permission denied/i.test(msg)) throw new Error("\u6570\u636E\u5E93\u62D2\u7EDD\u4E86\u8FD9\u6B21\u4FEE\u6539\uFF1A\u8BF7\u786E\u8BA4\u5F53\u524D\u8D26\u53F7\u662F\u7BA1\u7406\u5458");
    throw new Error("\u4FEE\u6539\u516C\u5F00\u72B6\u6001\u5931\u8D25\uFF1A" + msg);
  }
}
async function removeRecord(id) {
  countRequest();
  unwrap(await db.from(TABLE).delete().eq("id", id), "\u5220\u9664\u6587\u4EF6\u8BB0\u5F55\u5931\u8D25");
}
function publicUrl(id, type, { width, height, resize = "cover" } = {}) {
  const bucket = bucketFor(type);
  let url = `${SUPABASE.url}/storage/v1/object/public/${bucket}/${encodePath(id)}`;
  if (width) {
    url += `?width=${width}`;
    if (height) url += `&height=${height}`;
    url += `&resize=${resize}`;
  }
  return url;
}
function thumbUrl(file, width = 480, height = 320) {
  if (file.type !== "image") return "";
  return publicUrl(file.id, file.type, { width, height });
}

// assets/js/data/settingsRepo.js
var TABLE2 = T.settings;
async function load() {
  countRequest();
  const rows2 = unwrap(await db.from(TABLE2).select("key,value"), "\u8BBE\u7F6E\u52A0\u8F7D\u5931\u8D25") || [];
  const result = { globalBg: "", navLinks: [], featured: [] };
  rows2.forEach((row) => {
    if (row.key === SETTINGS_KEYS.navLinks) result.navLinks = Array.isArray(row.value) ? row.value : [];
    if (row.key === SETTINGS_KEYS.globalBg) result.globalBg = typeof row.value === "string" ? row.value : "";
    if (row.key === SETTINGS_KEYS.featured) {
      result.featured = Array.isArray(row.value) ? row.value.filter((id) => typeof id === "string") : [];
    }
  });
  return result;
}
async function save(key, value) {
  countRequest();
  unwrap(await db.from(TABLE2).upsert({ key, value }), "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25");
}

// assets/js/services/settingsService.js
var DEFAULT_BG = PRESET_BGS[0].css;
async function refreshSettings() {
  const settings = await load();
  setSettings(settings);
  return settings;
}
function userBgKey(username) {
  return STORAGE_KEYS.userBg + username;
}
function getUserBg(username) {
  if (!username) return "";
  try {
    return localStorage.getItem(userBgKey(username)) || "";
  } catch {
    return "";
  }
}
function effectiveBg() {
  const personal = getUserBg(state.session?.username);
  if (personal) return personal;
  return state.settings.globalBg || DEFAULT_BG;
}
function setUserBg(value) {
  const username = state.session?.username;
  if (!username) throw new Error("\u8BF7\u5148\u767B\u5F55");
  try {
    localStorage.setItem(userBgKey(username), value);
  } catch {
    throw new Error("\u672C\u5730\u5B58\u50A8\u7A7A\u95F4\u4E0D\u8DB3\uFF0C\u8BF7\u6539\u7528\u66F4\u5C0F\u7684\u80CC\u666F\u56FE");
  }
}
async function setGlobalBg(value) {
  if (state.session?.role !== "super") throw new Error("\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u8BBE\u7F6E\u5168\u5C40\u80CC\u666F");
  await save("global_bg", value);
  setSettings({ ...state.settings, globalBg: value });
}
function clearUserBg() {
  const username = state.session?.username;
  if (!username) return;
  try {
    localStorage.removeItem(userBgKey(username));
  } catch {
  }
}
function applyBackground() {
  const bg = effectiveBg();
  const body = document.body;
  if (bg.startsWith("data:") || /^https?:/i.test(bg)) {
    body.className = "has-bg";
    body.style.background = "";
    body.style.backgroundImage = `url("${bg}")`;
  } else {
    body.className = "";
    body.style.backgroundImage = "";
    body.style.background = bg;
  }
}
function featuredIds() {
  return Array.isArray(state.settings.featured) ? state.settings.featured : [];
}
function isFeatured(fileId) {
  const file = state.files.find((f) => f.id === fileId);
  if (file && file.isPublic !== void 0) return file.isPublic === true;
  return featuredIds().includes(fileId);
}
async function setFeatured(fileId, on2) {
  if (!canFeatureFile(state.session)) throw new Error("\u4EC5\u7BA1\u7406\u5458\u53EF\u8BBE\u7F6E\u5BF9\u5916\u5C55\u793A");
  const id = String(fileId || "");
  if (!id) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728");
  const file = state.files.find((f) => f.id === id);
  if (file && file.isPublic !== void 0) {
    await setPublic(id, on2);
    setFiles(state.files.map((f) => f.id === id ? { ...f, isPublic: !!on2 } : f));
    return;
  }
  const current = featuredIds();
  const next = on2 ? current.includes(id) ? current : [...current, id] : current.filter((x) => x !== id);
  if (next.length === current.length && on2 === current.includes(id)) return current;
  await save(SETTINGS_KEYS.featured, next);
  setSettings({ ...state.settings, featured: next });
  return next;
}
async function addNavLink(link) {
  if (state.session?.role !== "super") throw new Error("\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u4FEE\u6539\u5BFC\u822A");
  const next = [...state.settings.navLinks || [], link];
  await save("nav_links", next);
  setSettings({ ...state.settings, navLinks: next });
}
async function removeNavLink(index) {
  if (state.session?.role !== "super") throw new Error("\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u4FEE\u6539\u5BFC\u822A");
  const next = [...state.settings.navLinks || []];
  next.splice(index, 1);
  await save("nav_links", next);
  setSettings({ ...state.settings, navLinks: next });
}
function readBackgroundImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("\u8BF7\u9009\u62E9\u56FE\u7247\u6587\u4EF6");
  if (file.size > LIMITS.maxBgSize) throw new Error("\u80CC\u666F\u56FE\u9700\u5C0F\u4E8E 15MB");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("\u56FE\u7247\u8BFB\u53D6\u5931\u8D25"));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("\u56FE\u7247\u89E3\u7801\u5931\u8D25\uFF0C\u8BF7\u66F4\u6362\u56FE\u7247"));
      img.onload = () => {
        const skipResize = img.width <= LIMITS.bgMaxWidth && file.size < LIMITS.bgSkipBytes;
        if (skipResize) {
          resolve({ dataUrl: event.target.result, width: img.width, height: img.height, compressed: false });
          return;
        }
        let width = img.width;
        let height = img.height;
        if (width > LIMITS.bgMaxWidth) {
          height = Math.round(height * LIMITS.bgMaxWidth / width);
          width = LIMITS.bgMaxWidth;
        }
        try {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          resolve({
            dataUrl: canvas.toDataURL("image/jpeg", 0.85),
            width,
            height,
            compressed: true
          });
        } catch (err) {
          reject(new Error("\u56FE\u7247\u538B\u7F29\u5931\u8D25\uFF1A" + err.message));
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// assets/js/services/fileService.js
async function refreshFiles() {
  const files2 = await list2();
  setFiles(files2);
  return files2;
}
function isGuest() {
  return !state.session;
}
function visibleFiles() {
  if (!isGuest()) return state.files;
  const legacy = new Set(featuredIds());
  return state.files.filter((f) => f.isPublic === true || f.isPublic === void 0 && legacy.has(f.id));
}
function queryFiles({ keyword = "", type = "all", sort = "new" } = {}) {
  const kw = keyword.trim().toLowerCase();
  const list4 = visibleFiles().filter((f) => {
    const matchKw = !kw || f.name.toLowerCase().includes(kw);
    const matchType = type === "all" || f.type === type;
    return matchKw && matchType;
  });
  const sorters = {
    new: (a, b) => b.time.localeCompare(a.time),
    old: (a, b) => a.time.localeCompare(b.time),
    name: (a, b) => a.name.localeCompare(b.name),
    size: (a, b) => b.size - a.size
  };
  return list4.sort(sorters[sort] || sorters.new);
}
function stats() {
  const files2 = visibleFiles();
  return {
    count: files2.length,
    totalSize: files2.reduce((sum, f) => sum + (f.size || 0), 0)
  };
}
function typeDistribution() {
  const counter = { image: 0, video: 0, text: 0, doc: 0, other: 0 };
  visibleFiles().forEach((f) => {
    counter[f.type] = (counter[f.type] || 0) + 1;
  });
  return counter;
}
function findById(id) {
  return state.files.find((f) => f.id === id) || null;
}
function previewUrl(file) {
  return publicUrl(file.id, file.type);
}
function thumbnailUrl(file) {
  return thumbUrl(file);
}
async function uploadFiles(files2, hooks = {}) {
  const session = state.session;
  if (!session) throw new Error("\u8BF7\u5148\u767B\u5F55\u540E\u518D\u4E0A\u4F20\u6587\u4EF6");
  const list4 = Array.from(files2 || []);
  let uploaded = 0;
  for (const file of list4) {
    if (file.size > LIMITS.maxFileSize) {
      hooks.onError?.(file, new Error("\u8D85\u8FC7 500MB \u5355\u6587\u4EF6\u4E0A\u9650"));
      continue;
    }
    const path = buildObjectPath(file);
    const kind = fileKindOf(file.name);
    hooks.onStart?.(file, path);
    try {
      hooks.onProgress?.(file, 15);
      await uploadObject(path, file, kind);
      hooks.onProgress?.(file, 75);
      await insert({
        id: path,
        name: file.name,
        size: file.size,
        type: kind,
        uploader: session.username
      });
      hooks.onProgress?.(file, 100);
      hooks.onDone?.(file, path);
      uploaded += 1;
    } catch (err) {
      hooks.onError?.(file, err);
    }
  }
  if (uploaded) await refreshFiles();
  return uploaded;
}
async function deleteFile(file) {
  if (!file) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728");
  if (!canDeleteFile(file, state.session, state.users)) throw new Error("\u65E0\u6743\u9650\u5220\u9664\u8BE5\u6587\u4EF6");
  await removeRecord(file.id);
  setFiles(state.files.filter((f) => f.id !== file.id));
  if (featuredIds().includes(file.id)) {
    try {
      await setFeatured(file.id, false);
    } catch (err) {
      console.warn("[fileService] \u79FB\u51FA\u516C\u5F00\u6E05\u5355\u5931\u8D25:", err.message);
    }
  }
  try {
    await withTimeout(removeObject(file.id, file.type), TIMING.requestTimeout, "\u5BF9\u8C61\u5220\u9664\u8D85\u65F6");
  } catch (err) {
    console.warn("[fileService] \u5B58\u50A8\u5BF9\u8C61\u5220\u9664\u5931\u8D25\uFF0C\u53EF\u80FD\u4EA7\u751F\u5B64\u513F\u6587\u4EF6:", err.message);
  }
  await refreshFiles();
}
async function downloadFile(file) {
  if (!file) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728");
  const url = previewUrl(file);
  if (file.size >= LIMITS.directDownload) {
    window.open(url, "_blank", "noopener");
    return "external";
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`\u4E0B\u8F7D\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2e3);
  return "blob";
}
async function fetchTextPreview(file) {
  if (file.size > LIMITS.textPreviewBytes) return null;
  const response = await withTimeout(fetch(previewUrl(file)), 5e3, "\u6587\u672C\u8BFB\u53D6\u8D85\u65F6");
  if (!response.ok) throw new Error("\u6587\u672C\u8BFB\u53D6\u5931\u8D25");
  return response.text();
}

// assets/js/data/logRepo.js
var TABLE3 = T.logs;
async function append({ msg, type = "info", username = "\u6E38\u5BA2" }) {
  countRequest();
  const { error } = await db.from(TABLE3).insert({ msg, type, username });
  if (error) console.warn("[logRepo] \u65E5\u5FD7\u5199\u5165\u5931\u8D25:", error.message);
}
async function recent(limit = 60) {
  countRequest();
  const { data, error } = await db.from(TABLE3).select("msg,type,username,created_at").order("created_at", { ascending: false }).limit(limit);
  if (error) {
    console.warn("[logRepo] \u65E5\u5FD7\u8BFB\u53D6\u5931\u8D25:", error.message);
    return [];
  }
  return (data || []).reverse();
}
async function purge() {
  countRequest();
  const { error } = await db.from(TABLE3).delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) throw new Error("\u65E5\u5FD7\u6E05\u7406\u5931\u8D25\uFF1A" + error.message);
}
function subscribe(onInsert) {
  const channel = db.channel("logs-realtime").on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: TABLE3 },
    (payload) => onInsert(payload.new)
  ).subscribe();
  return () => db.removeChannel(channel);
}

// assets/js/services/logService.js
var dedupe = /* @__PURE__ */ new Map();
var unsubscribe = null;
function nowClock() {
  return (/* @__PURE__ */ new Date()).toLocaleTimeString();
}
function keyOf(username, msg) {
  return `${username || ""}|${msg}`;
}
function markPending(username, msg) {
  dedupe.set(keyOf(username, msg), Date.now() + 8e3);
  if (dedupe.size > 200) {
    const cutoff = Date.now();
    for (const [k, v] of dedupe) if (v < cutoff) dedupe.delete(k);
  }
}
function consumePending(username, msg) {
  const k = keyOf(username, msg);
  const until = dedupe.get(k);
  if (until && until > Date.now()) {
    dedupe.delete(k);
    return true;
  }
  return false;
}
function pushLocal(entry) {
  const next = [...state.logs, entry];
  if (next.length > LIMITS.logBuffer) next.splice(0, next.length - LIMITS.logBuffer);
  setLogs(next);
}
async function add(msg, type = "info") {
  const username = state.session?.username || "\u6E38\u5BA2";
  pushLocal({ t: nowClock(), msg: `[${username}] ${msg}`, type });
  if (!state.session) return;
  markPending(username, msg);
  try {
    await append({ msg, type, username });
  } catch (err) {
    console.warn("[logService] \u65E5\u5FD7\u843D\u5E93\u5931\u8D25:", err.message);
  }
}
async function addAs(username, msg, type = "info") {
  const name = String(username || "\u5C0F\u9C7C").slice(0, 20);
  pushLocal({ t: nowClock(), msg: `[${name}] ${msg}`, type });
  if (!state.session) return;
  markPending(name, msg);
  try {
    await append({ msg, type, username: name });
  } catch (err) {
    console.warn("[logService] \u684C\u5BA0\u65E5\u5FD7\u843D\u5E93\u5931\u8D25:", err.message);
  }
}
async function pull() {
  try {
    const rows2 = await recent(60);
    if (!rows2.length) return;
    const cutoff = Date.now() - LIMITS.logRetentionMs;
    const fresh = rows2.filter((r) => !r.created_at || new Date(r.created_at).getTime() >= cutoff);
    if (!fresh.length) {
      setLogs([]);
      dedupe.clear();
      return;
    }
    dedupe.clear();
    setLogs(
      fresh.map((r) => ({
        t: r.created_at ? new Date(r.created_at).toLocaleTimeString() : nowClock(),
        msg: (r.username ? `[${r.username}] ` : "") + r.msg,
        type: r.type || "info"
      }))
    );
  } catch (err) {
    console.warn("[logService] \u65E5\u5FD7\u62C9\u53D6\u5931\u8D25:", err.message);
  }
}
function subscribeRealtime() {
  if (unsubscribe) return unsubscribe;
  unsubscribe = subscribe((row) => {
    if (!row) return;
    if (consumePending(row.username, row.msg)) return;
    pushLocal({
      t: row.created_at ? new Date(row.created_at).toLocaleTimeString() : nowClock(),
      msg: `[${row.username || "\u6E38\u5BA2"}] ${row.msg}`,
      type: row.type || "info"
    });
  });
  return unsubscribe;
}
async function purgeIfAllowed() {
  if (!state.session) return;
  try {
    await purge();
  } catch (err) {
    console.warn("[logService] \u65E5\u5FD7\u5E93\u6E05\u7406\u5931\u8D25\uFF08\u53EF\u80FD\u53EA\u6709\u7BA1\u7406\u5458\u80FD\u6E05\u7A7A\uFF09:", err.message);
  }
  setLogs([]);
  dedupe.clear();
  await add("\u5DF2\u81EA\u52A8\u6E05\u9664\u5B9E\u65F6\u65E5\u5FD7\u5185\u5BB9\u548C\u7F13\u5B58", "sys");
}
async function clearAll() {
  if (!state.session) return;
  await purge();
  setLogs([]);
  dedupe.clear();
  await addAs("\u7BA1\u7406\u5458", "\u5DF2\u624B\u52A8\u6E05\u7A7A\u5168\u90E8\u5B9E\u65F6\u65E5\u5FD7", "sys");
}

// assets/js/data/presenceRepo.js
var TABLE4 = T.presence;
async function touch(vid, username) {
  countRequest();
  const { error } = await db.from(TABLE4).upsert({ vid, username, last_active: (/* @__PURE__ */ new Date()).toISOString() });
  if (error) console.warn("[presenceRepo] \u5FC3\u8DF3\u5199\u5165\u5931\u8D25:", error.message);
}
async function pruneBefore(isoTime) {
  countRequest();
  const { error } = await db.from(TABLE4).delete().lt("last_active", isoTime);
  if (error) console.warn("[presenceRepo] \u8FC7\u671F\u4F1A\u8BDD\u6E05\u7406\u5931\u8D25:", error.message);
}
async function list3(cutoffIso) {
  countRequest();
  const { data, error } = await db.from(TABLE4).select("vid,username,last_active").gt("last_active", cutoffIso).order("last_active", { ascending: false }).limit(50);
  if (error) throw error;
  return data || [];
}
async function count() {
  countRequest();
  const { count: total, error } = await db.from(TABLE4).select("vid", { count: "exact", head: true });
  if (error) throw error;
  return total || 0;
}

// assets/js/services/monitorService.js
var SERIES_LENGTH = 20;
var latencySeries = [];
var availabilitySeries = [];
var visitorId = "";
async function pingDb() {
  const { error } = await db.from(T.settings).select("key", { count: "exact", head: true });
  if (error) throw error;
  return true;
}
async function ping() {
  const started = performance.now();
  let ready = false;
  let status = "\u65E0\u6CD5\u8FDE\u63A5";
  try {
    await withTimeout(pingDb(), TIMING.requestTimeout, "\u8FDE\u63A5\u8D85\u65F6");
    ready = true;
    status = "\u5DF2\u8FDE\u63A5";
  } catch (err) {
    ready = false;
    status = err.message === "\u8FDE\u63A5\u8D85\u65F6" ? "\u8FDE\u63A5\u8D85\u65F6\uFF08\u79BB\u7EBF\u6A21\u5F0F\uFF09" : "\u6570\u636E\u5E93\u9519\u8BEF";
  }
  const latency = Math.round(performance.now() - started);
  pushSample(latency, ready);
  patchMetrics({ latency, ready, status });
  return { latency, ready, status };
}
function pushSample(latency, ready) {
  latencySeries.push(latency);
  availabilitySeries.push(ready ? 100 : 0);
  if (latencySeries.length > SERIES_LENGTH) latencySeries.shift();
  if (availabilitySeries.length > SERIES_LENGTH) availabilitySeries.shift();
}
var latencyData = () => latencySeries.slice();
var availabilityData = () => availabilitySeries.slice();
function ensureVisitorId() {
  if (visitorId) return visitorId;
  try {
    visitorId = sessionStorage.getItem(STORAGE_KEYS.visitor) || "";
    if (!visitorId) {
      visitorId = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(STORAGE_KEYS.visitor, visitorId);
    }
  } catch {
    visitorId = "v" + Date.now().toString(36);
  }
  return visitorId;
}
var currentVisitorId = () => ensureVisitorId();
async function touchPresence() {
  if (!state.session) return;
  await touch(ensureVisitorId(), state.session.username);
}
async function refreshOnline() {
  if (!state.session) {
    patchMetrics({ online: 0 });
    return 0;
  }
  const cutoff = new Date(Date.now() - LIMITS.presenceTtlMs).toISOString();
  await pruneBefore(cutoff);
  const online = await count();
  patchMetrics({ online });
  return online;
}
function markSynced() {
  patchMetrics({ lastSyncAt: Date.now() });
}

// assets/js/data/avatarRepo.js
var BUCKET2 = SUPABASE.buckets[SUPABASE.avatarBucketKey];
var FOLDER = SUPABASE.avatarFolder;
function avatarPath(uid) {
  return `${FOLDER}/${uid}.webp`;
}
function avatarUrl(uid) {
  if (!uid) return "";
  return `${SUPABASE.url}/storage/v1/object/public/${BUCKET2}/${encodeURIComponent(avatarPath(uid))}`;
}
async function uploadAvatar(uid, blob) {
  countRequest();
  await removeAvatar(uid).catch(() => {
  });
  let res = await db.storage.from(BUCKET2).upload(avatarPath(uid), blob, { upsert: false, contentType: "image/webp" });
  if (res.error && /409|duplicate|already exists|conflict|unique/i.test(res.error.message)) {
    res = await db.storage.from(BUCKET2).upload(avatarPath(uid), blob, { upsert: true, contentType: "image/webp" });
  }
  if (res.error) throw new Error("\u5934\u50CF\u4E0A\u4F20\u5931\u8D25\uFF1A" + res.error.message);
}
async function removeAvatar(uid) {
  if (!uid) return;
  countRequest();
  const { error } = await db.storage.from(BUCKET2).remove([avatarPath(uid)]);
  if (error && !/not found|NoSuchKey|404/i.test(error.message)) {
    throw new Error("\u5934\u50CF\u5220\u9664\u5931\u8D25\uFF1A" + error.message);
  }
}

// assets/js/services/avatarService.js
function versionStamp(uid) {
  try {
    return localStorage.getItem("fh-avatar-ver:" + uid) || "";
  } catch {
    return "";
  }
}
function getAvatarUrl(uid) {
  if (!uid) return "";
  if (state.avatarCache && state.avatarCache.uid === uid && state.avatarCache.dataUrl) {
    return state.avatarCache.dataUrl;
  }
  const base = avatarUrl(uid);
  const v = versionStamp(uid) || state.avatarBust;
  return base + (base.includes("?") ? "&" : "?") + "v=" + v;
}
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("\u8BF7\u9009\u62E9\u56FE\u7247\u6587\u4EF6"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("\u56FE\u7247\u8BFB\u53D6\u5931\u8D25"));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("\u56FE\u7247\u89E3\u7801\u5931\u8D25\uFF0C\u8BF7\u66F4\u6362\u56FE\u7247"));
      img.onload = () => resolve(img);
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}
function exportCropped(img, { view, scale, ox, oy }) {
  const size = SUPABASE.avatarSize;
  const iw = img.width, ih = img.height;
  let sx = -ox / scale;
  let sy = -oy / scale;
  let sw = view / scale;
  let sh = view / scale;
  sx = Math.min(Math.max(0, sx), Math.max(0, iw - sw));
  sy = Math.min(Math.max(0, sy), Math.max(0, ih - sh));
  sw = Math.min(sw, iw - sx);
  sh = Math.min(sh, ih - sy);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("\u5934\u50CF\u538B\u7F29\u5931\u8D25"));
      resolve({ blob, dataUrl: canvas.toDataURL("image/webp", 0.85) });
    }, "image/webp", 0.85);
  });
}
async function uploadBlob(blob, dataUrl) {
  const session = state.session;
  if (!session?.uid) throw new Error("\u8BF7\u5148\u767B\u5F55\u540E\u518D\u8BBE\u7F6E\u5934\u50CF");
  await uploadAvatar(session.uid, blob);
  try {
    localStorage.setItem("fh-avatar-ver:" + session.uid, String(Date.now()));
  } catch {
  }
  state.avatarCache = { uid: session.uid, dataUrl };
  return dataUrl;
}
async function removeCurrent() {
  const session = state.session;
  if (!session?.uid) throw new Error("\u8BF7\u5148\u767B\u5F55");
  await removeAvatar(session.uid);
  try {
    localStorage.removeItem("fh-avatar-ver:" + session.uid);
  } catch {
  }
  state.avatarCache = { uid: "", dataUrl: "" };
}

// assets/js/ui/navUI.js
var lastCustomSignature = "";
function toggle(id, visible) {
  const el = $(`#${id}`);
  if (el) el.classList.toggle("hidden", !visible);
}
function renderTopAvatar(session) {
  const textEl = $("#topbar-avatar-text");
  const imgEl = $("#topbar-avatar-img");
  if (!imgEl || !textEl) return;
  const url = getAvatarUrl(session && session.uid);
  if (!url) {
    imgEl.classList.add("hidden");
    imgEl.removeAttribute("src");
    textEl.textContent = "?";
    textEl.classList.remove("hidden");
    return;
  }
  textEl.textContent = (session.username || "?").slice(0, 1).toUpperCase();
  imgEl.onerror = () => {
    imgEl.classList.add("hidden");
    textEl.classList.remove("hidden");
  };
  imgEl.onload = () => {
    imgEl.classList.remove("hidden");
    textEl.classList.add("hidden");
  };
  imgEl.src = url;
}
function renderNav() {
  const session = state.session;
  const logged = isLoggedIn(session);
  toggle("nav-dashboard", logged);
  toggle("nav-settings", logged);
  toggle("nav-admin-files", isAdmin(session));
  toggle("nav-chat", logged);
  toggle("nav-users", isAdmin(session));
  toggle("nav-navs", isAdmin(session));
  toggle("nav-server", isSuper(session));
  toggle("btn-clear-logs", isAdmin(session));
  toggle("user-area-guest", !logged);
  toggle("user-area-login", logged);
  renderTopAvatar(session);
  renderCustomNavs();
}
function renderCustomNavs() {
  const box = $("#custom-navs");
  if (!box) return;
  if (!isAdmin(state.session)) {
    if (box.innerHTML !== "") {
      box.innerHTML = "";
      lastCustomSignature = "";
    }
    return;
  }
  const links = [...NAV_PRESET, ...state.settings.navLinks || []];
  const signature = links.map((l) => `${l.name}|${l.url}|${l.icon}|${l.target}`).join("~");
  if (signature === lastCustomSignature) return;
  lastCustomSignature = signature;
  box.innerHTML = links.map(
    (l, i) => `<div class="nav-item" data-custom-index="${i}" title="${escapeHtml(l.url || "")}">
        <i class="fa ${escapeHtml(l.icon || "fa-link")}"></i><span>${escapeHtml(l.name || "")}</span>
      </div>`
  ).join("");
  box.querySelectorAll("[data-custom-index]").forEach((el) => {
    el.addEventListener("click", () => {
      const link = links[Number(el.dataset.customIndex)];
      if (link?.url) window.open(link.url, link.target || "_self");
    });
  });
}
function markActiveView(view) {
  document.querySelectorAll(".nav-item[data-view]").forEach((el) => {
    el.classList.toggle("active", el.dataset.view === view);
  });
}

// assets/js/ui/modal.js
function open(id) {
  const modal = $(`#${id}`);
  if (!modal) return;
  modal.style.display = "flex";
  modal.classList.add("fade-in");
}
function close(id) {
  const modal = $(`#${id}`);
  if (!modal) return;
  modal.style.display = "none";
}
function closeAll() {
  document.querySelectorAll(".modal-mask").forEach((m) => {
    m.style.display = "none";
  });
}
function bindDismissals(ids) {
  ids.forEach((id) => {
    const modal = $(`#${id}`);
    if (!modal) return;
    modal.addEventListener("click", (event) => {
      if (event.target === modal) close(id);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAll();
  });
}
function showError(id, message) {
  const el = $(`#${id}`);
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
}
function hideError(id) {
  const el = $(`#${id}`);
  if (!el) return;
  el.textContent = "";
  el.classList.add("hidden");
}

// assets/js/ui/toast.js
var ICONS = { ok: "fa-check-circle", err: "fa-exclamation-circle", warn: "fa-exclamation-triangle", info: "fa-info-circle" };
function toast(message, type = "info", duration = 2600) {
  const box = $("#toast-box");
  if (!box) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="fa ${ICONS[type] || ICONS.info} mr-1.5"></i>${message}`;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    el.style.transition = "all .2s";
    setTimeout(() => el.remove(), 220);
  }, duration);
}

// assets/js/ui/authUI.js
var cooldowns = { email: 0 };
var cooldownTimers = {};
function setTab(tab) {
  const loginTab = tab === "login";
  $("#form-login").classList.toggle("hidden", !loginTab);
  $("#form-reg").classList.toggle("hidden", loginTab);
  const base = "flex-1 py-2 rounded-lg font-medium text-sm transition ";
  $("#tab-login").className = base + (loginTab ? "bg-indigo-500 text-white" : "text-slate-400 hover:bg-white/5");
  $("#tab-reg").className = base + (!loginTab ? "bg-indigo-500 text-white" : "text-slate-400 hover:bg-white/5");
}
function openAuth(tab) {
  open("auth-modal");
  setTab(tab || "login");
  ["login-err", "reg-err"].forEach(hideError);
}
function startCooldown(kind, button) {
  const seconds = Math.round(AUTH.otpCooldownMs / 1e3);
  cooldowns[kind] = Date.now() + AUTH.otpCooldownMs;
  button.disabled = true;
  const tick = () => {
    const left = Math.ceil((cooldowns[kind] - Date.now()) / 1e3);
    if (left <= 0) {
      clearInterval(cooldownTimers[kind]);
      button.disabled = false;
      button.textContent = "\u91CD\u65B0\u83B7\u53D6";
      return;
    }
    button.textContent = `${left}s`;
  };
  button.textContent = `${seconds}s`;
  clearInterval(cooldownTimers[kind]);
  cooldownTimers[kind] = setInterval(tick, 500);
}
async function submitLogin() {
  const username = $("#login-user").value.trim();
  const password = $("#login-pass").value;
  hideError("login-err");
  if (!username || !password) {
    showError("login-err", "\u8BF7\u8F93\u5165\u8D26\u53F7\u548C\u5BC6\u7801");
    return;
  }
  const button = $("#btn-login");
  button.disabled = true;
  try {
    const session = await login(username, password);
    $("#login-pass").value = "";
    close("auth-modal");
    toast(`\u6B22\u8FCE\u56DE\u6765\uFF0C${escapeHtml(session.username)}`, "ok");
  } catch (err) {
    showError("login-err", err.message);
  } finally {
    button.disabled = false;
  }
}
async function sendRegEmailCode() {
  hideError("reg-err");
  const button = $("#btn-reg-email-send");
  const email = $("#reg-email").value.trim();
  if (!email) return showError("reg-err", "\u8BF7\u5148\u586B\u5199 QQ \u90AE\u7BB1");
  button.disabled = true;
  try {
    await checkRegisterEmail(email);
    await sendEmailCode(email, true);
    startCooldown("email", button);
    toast("\u9A8C\u8BC1\u7801\u5DF2\u53D1\u5230 QQ \u90AE\u7BB1\uFF0C\u7559\u610F\u5783\u573E\u90AE\u4EF6", "ok");
  } catch (err) {
    button.disabled = false;
    showError("reg-err", err.message);
  }
}
async function submitRegister() {
  hideError("reg-err");
  const nickname = $("#reg-user").value.trim();
  const email = $("#reg-email").value.trim();
  const code = $("#reg-code").value;
  const pass = $("#reg-pass").value;
  const pass2 = $("#reg-pass2").value;
  const button = $("#btn-reg");
  if (!/^[A-Za-z0-9]{6,64}$/.test(pass)) {
    return showError("reg-err", "\u5BC6\u7801 6 \u4F4D\u4EE5\u4E0A\uFF0C\u53EA\u80FD\u7528\u6570\u5B57\u548C\u5B57\u6BCD");
  }
  if (pass !== pass2) {
    return showError("reg-err", "\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4");
  }
  button.disabled = true;
  try {
    const session = await registerWithEmailCode(email, code, nickname, pass);
    $("#reg-code").value = "";
    $("#reg-pass").value = "";
    $("#reg-pass2").value = "";
    close("auth-modal");
    toast(`\u6CE8\u518C\u6210\u529F\uFF0C\u5DF2\u81EA\u52A8\u767B\u5F55\uFF1A${session.username}`, "ok");
  } catch (err) {
    showError("reg-err", err.message);
  } finally {
    button.disabled = false;
  }
}
function openResetModal() {
  ["forgot-email", "forgot-code", "forgot-pass-1", "forgot-pass-2"].forEach((id) => $(`#${id}`).value = "");
  hideError("forgot-err");
  open("forgot-modal");
}
async function sendResetCode() {
  hideError("forgot-err");
  const button = $("#btn-forgot-send");
  const email = $("#forgot-email").value.trim();
  if (!email) return showError("forgot-err", "\u8BF7\u5148\u586B\u5199\u6CE8\u518C\u90AE\u7BB1");
  button.disabled = true;
  try {
    await sendEmailCode(email, true);
    startCooldown("email", button);
    toast("\u9A8C\u8BC1\u7801\u5DF2\u53D1\u5230\u90AE\u7BB1\uFF0C\u7559\u610F\u5783\u573E\u90AE\u4EF6", "ok");
  } catch (err) {
    button.disabled = false;
    showError("forgot-err", err.message);
  }
}
async function submitReset() {
  hideError("forgot-err");
  const email = $("#forgot-email").value.trim();
  const code = $("#forgot-code").value.trim();
  const next = $("#forgot-pass-1").value;
  const confirm2 = $("#forgot-pass-2").value;
  const button = $("#confirm-forgot");
  button.disabled = true;
  try {
    await resetPasswordByEmail(email, code, next, confirm2);
    close("forgot-modal");
    close("auth-modal");
    toast("\u5BC6\u7801\u5DF2\u91CD\u7F6E\uFF0C\u8BF7\u7528\u65B0\u5BC6\u7801\u767B\u5F55", "ok");
  } catch (err) {
    showError("forgot-err", err.message);
  } finally {
    button.disabled = false;
  }
}
async function submitPasswordChange() {
  hideError("pass-err");
  const oldPassword = $("#old-pass").value;
  const next = $("#new-pass-1").value;
  const confirm2 = $("#new-pass-2").value;
  const button = $("#confirm-pass");
  button.disabled = true;
  try {
    await changePassword(oldPassword, next, confirm2);
    ["old-pass", "new-pass-1", "new-pass-2"].forEach((id) => $(`#${id}`).value = "");
    close("pass-modal");
    toast("\u5BC6\u7801\u4FEE\u6539\u6210\u529F\uFF0C\u8BF7\u7262\u8BB0\u65B0\u5BC6\u7801", "ok");
  } catch (err) {
    showError("pass-err", err.message);
  } finally {
    button.disabled = false;
  }
}
function initAuthUI() {
  ["#reg-code", "#forgot-code"].forEach((sel) => {
    const el = $(sel);
    if (el) el.maxLength = AUTH.otpLength;
  });
  $("#btn-login-open").addEventListener("click", () => openAuth("login"));
  $("#btn-reg-open").addEventListener("click", () => openAuth("reg"));
  $("#tab-login").addEventListener("click", () => setTab("login"));
  $("#tab-reg").addEventListener("click", () => setTab("reg"));
  $("#btn-login").addEventListener("click", submitLogin);
  $("#btn-reg").addEventListener("click", submitRegister);
  $("#btn-reg-email-send").addEventListener("click", sendRegEmailCode);
  $("#btn-forgot").addEventListener("click", openResetModal);
  $("#btn-forgot-send").addEventListener("click", sendResetCode);
  $("#confirm-forgot").addEventListener("click", submitReset);
  $("#cancel-forgot").addEventListener("click", () => close("forgot-modal"));
  $("#login-pass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitLogin();
  });
  $("#reg-code").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitRegister();
  });
  $("#reg-pass2").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitRegister();
  });
  $("#forgot-pass-2").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitReset();
  });
  $("#btn-pass-open").addEventListener("click", () => {
    ["old-pass", "new-pass-1", "new-pass-2"].forEach((id) => $(`#${id}`).value = "");
    hideError("pass-err");
    open("pass-modal");
  });
  $("#cancel-pass").addEventListener("click", () => close("pass-modal"));
  $("#confirm-pass").addEventListener("click", submitPasswordChange);
  $("#btn-logout").addEventListener("click", () => logout());
}

// assets/js/ui/filesUI.js
var GRID_CLASS = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";
function currentQuery() {
  return {
    keyword: $("#search-files").value,
    type: $("#filter-type").value,
    sort: $("#sort-type").value
  };
}
function mediaHtml(file) {
  if (file.type === "image") {
    const thumb = thumbnailUrl(file);
    return `<div class="w-full h-40 relative bg-gradient-to-br from-slate-800 to-slate-900" data-action="preview">
      <i class="fa fa-picture-o text-4xl text-white/25 absolute inset-0 flex items-center justify-center"></i>
      <img src="${escapeHtml(thumb)}" alt="" loading="lazy"
           class="w-full h-40 object-cover absolute inset-0" data-thumb>
    </div>`;
  }
  if (file.type === "video") {
    return `<div class="w-full h-40 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center" data-action="preview">
      <i class="fa fa-play-circle text-6xl text-white/70 hover:scale-110 hover:text-white transition"></i>
    </div>`;
  }
  return `<div class="w-full h-40 bg-gradient-to-br from-slate-800/80 to-slate-900 flex items-center justify-center" data-action="preview">
    <i class="fa ${TYPE_ICON[file.type] || TYPE_ICON.other} text-5xl ${TYPE_COLOR[file.type] || TYPE_COLOR.other}"></i>
  </div>`;
}
function cardHtml(file) {
  const deletable = canDeleteFile(file, state.session, state.users);
  const deleteBtn = deletable ? `<button data-action="delete" title="\u5220\u9664"
         class="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 transition">
         <i class="fa fa-trash-o"></i></button>` : "";
  const featured = isFeatured(file.id);
  const featureBtn = canFeatureFile(state.session) ? `<button data-action="feature" title="${featured ? "\u53D6\u6D88\u5BF9\u5916\u5C55\u793A" : "\u8BBE\u4E3A\u5BF9\u5916\u5C55\u793A\uFF08\u6E38\u5BA2\u53EF\u89C1\uFF09"}"
         class="text-xs px-2.5 py-1.5 rounded-lg transition ${featured ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30" : "bg-white/10 text-slate-300 hover:bg-white/20"}">
         <i class="fa ${featured ? "fa-star" : "fa-star-o"}"></i></button>` : "";
  const badge = featured && !isGuest() ? '<span class="absolute top-2 left-2 z-10 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/85 text-slate-900 font-medium"><i class="fa fa-star mr-1"></i>\u516C\u5F00\u4E2D</span>' : "";
  return `<div class="file-card fade-in relative" data-id="${escapeHtml(file.id)}">
    ${badge}
    ${mediaHtml(file)}
    <div class="p-3.5">
      <div class="font-medium text-sm text-slate-100 truncate" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
      <div class="text-xs text-slate-500 mt-1 flex items-center justify-between">
        <span>${formatSize(file.size)} \xB7 ${escapeHtml(file.time)}</span>
        <span class="tag bg-white/10 text-slate-400">${TYPE_LABEL[file.type] || "\u5176\u4ED6"}</span>
      </div>
      <div class="text-xs text-slate-600 mt-0.5">\u4E0A\u4F20\u8005\uFF1A${escapeHtml(file.uploader || "\u6E38\u5BA2")}</div>
      <div class="flex gap-2 mt-3">
        <button data-action="preview" class="flex-1 text-xs py-1.5 rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 transition"><i class="fa fa-eye"></i> \u9884\u89C8</button>
        <button data-action="download" class="flex-1 text-xs py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition"><i class="fa fa-download"></i> \u4E0B\u8F7D</button>
        ${featureBtn}
        ${deleteBtn}
      </div>
    </div>
  </div>`;
}
function updateStats() {
  const { count: count2, totalSize } = stats();
  $("#stat-count").textContent = count2;
  $("#stat-size").textContent = formatSize(totalSize);
}
function renderFiles() {
  const list4 = queryFiles(currentQuery());
  const grid = $("#file-grid");
  const guest = isGuest();
  const empty = $("#file-empty");
  empty.classList.toggle("hidden", list4.length > 0);
  if (!list4.length) {
    empty.innerHTML = guest ? '<i class="fa fa-lock text-5xl mb-4 opacity-50"></i><p>\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5BF9\u5916\u516C\u5F00\u7684\u5185\u5BB9</p><p class="text-xs mt-2">\u767B\u5F55\u540E\u53EF\u4EE5\u770B\u5230\u5168\u90E8\u6587\u4EF6</p>' : '<i class="fa fa-inbox text-5xl mb-4 opacity-50"></i><p>\u6682\u65E0\u6587\u4EF6</p>';
  }
  grid.className = state.ui.viewMode === "grid" ? GRID_CLASS : "flex flex-col gap-3";
  grid.innerHTML = list4.map(cardHtml).join("");
  $$("#file-grid img[data-thumb]").forEach((img) => {
    img.addEventListener("error", () => img.remove(), { once: true });
  });
}
function docPreview(file) {
  return `<div class="bg-slate-800 border border-white/10 rounded-2xl p-10 text-center max-w-md shadow-2xl">
    <i class="fa ${TYPE_ICON[file.type] || TYPE_ICON.other} text-5xl text-slate-500 mb-4"></i>
    <div class="font-medium text-white break-all">${escapeHtml(file.name)}</div>
    <div class="text-sm text-slate-400 mt-1">${formatSize(file.size)} \xB7 ${escapeHtml(TYPE_LABEL[file.type] || "\u5176\u4ED6")}\u6587\u4EF6</div>
    <div class="text-xs text-slate-500 mt-2">\u8BE5\u7C7B\u578B\u6682\u4E0D\u652F\u6301\u5728\u7EBF\u9884\u89C8\uFF0C\u53EF\u4E0B\u8F7D\u540E\u67E5\u770B</div>
  </div>`;
}
async function openPreview(file) {
  open("preview-modal");
  const box = $("#preview-content");
  box.innerHTML = '<div class="px-10 py-16 text-slate-400"><i class="fa fa-spinner fa-spin mr-2"></i>\u6B63\u5728\u52A0\u8F7D\u6587\u4EF6\u2026</div>';
  const url = previewUrl(file);
  try {
    if (file.type === "image") {
      box.innerHTML = `<div class="flex flex-col items-center gap-3">
        <img src="${escapeHtml(url)}" alt="${escapeHtml(file.name)}"
             class="max-w-[92vw] max-h-[80vh] object-contain rounded-xl shadow-2xl">
        <div class="text-xs text-slate-400">${escapeHtml(file.name)} \xB7 ${formatSize(file.size)}</div>
      </div>`;
      const img = box.querySelector("img");
      img?.addEventListener("error", () => {
        box.innerHTML = docPreview(file);
      });
      img?.addEventListener("load", () => {
        const info = box.querySelector(".text-xs");
        if (info) info.textContent = `${file.name} \xB7 ${img.naturalWidth} \xD7 ${img.naturalHeight} \xB7 ${formatSize(file.size)}`;
      });
      return;
    }
    if (file.type === "video") {
      box.innerHTML = `<video src="${escapeHtml(url)}" controls autoplay class="max-w-[92vw] max-h-[90vh] rounded-xl shadow-2xl"></video>`;
      return;
    }
    if (file.type === "text") {
      const text = await fetchTextPreview(file);
      if (text !== null) {
        const clipped = text.slice(0, LIMITS.textPreviewChars);
        const note = text.length > LIMITS.textPreviewChars ? '<div class="text-amber-400 mt-4">\u2026\u2026\uFF08\u5185\u5BB9\u8FC7\u957F\u5DF2\u622A\u65AD\uFF09</div>' : "";
        box.innerHTML = `<div class="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-2xl max-h-[80vh] overflow-auto">
          <div class="text-white font-mono text-sm whitespace-pre-wrap">${escapeHtml(clipped)}</div>${note}</div>`;
        return;
      }
    }
    box.innerHTML = docPreview(file);
  } catch (err) {
    box.innerHTML = docPreview(file);
    console.warn("[filesUI] \u9884\u89C8\u5931\u8D25:", err.message);
  }
}
function closePreview() {
  close("preview-modal");
  $("#preview-content").innerHTML = "";
}
async function handleDownload(file) {
  try {
    const mode = await downloadFile(file);
    await add(`\u4E0B\u8F7D\u4E86\u300C${file.name}\u300D\uFF08${formatSize(file.size)}\uFF09`, "info");
    if (mode === "external") toast("\u6587\u4EF6\u8F83\u5927\uFF0C\u5DF2\u5728\u65B0\u7A97\u53E3\u6253\u5F00\uFF0C\u53EF\u53E6\u5B58\u4E3A", "info");
  } catch (err) {
    toast("\u4E0B\u8F7D\u5931\u8D25\uFF1A" + err.message, "err");
  }
}
async function handleFeature(file) {
  const on2 = !isFeatured(file.id);
  try {
    await setFeatured(file.id, on2);
    await add(`${on2 ? "\u516C\u5F00" : "\u53D6\u6D88\u516C\u5F00"}\u4E86\u300C${file.name}\u300D`, on2 ? "ok" : "info");
    toast(on2 ? "\u5DF2\u8BBE\u4E3A\u5BF9\u5916\u5C55\u793A\uFF0C\u6E38\u5BA2\u53EF\u89C1" : "\u5DF2\u53D6\u6D88\u5BF9\u5916\u5C55\u793A\uFF0C\u6E38\u5BA2\u4E0D\u53EF\u89C1", "ok");
    renderFiles();
  } catch (err) {
    toast("\u64CD\u4F5C\u5931\u8D25\uFF1A" + err.message, "err");
  }
}
async function handleDelete(file) {
  if (!confirm(`\u786E\u5B9A\u5220\u9664\u6587\u4EF6\u300C${file.name}\u300D\u5417\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002`)) return;
  try {
    await deleteFile(file);
    await add(`\u5220\u9664\u4E86\u300C${file.name}\u300D`, "warn");
    toast("\u5DF2\u5220\u9664", "ok");
    updateStats();
  } catch (err) {
    toast("\u5220\u9664\u5931\u8D25\uFF1A" + err.message, "err");
    renderFiles();
  }
}
function bindGrid() {
  const grid = $("#file-grid");
  grid.addEventListener("click", async (event) => {
    const actionEl = event.target.closest("[data-action]");
    const card = event.target.closest("[data-id]");
    if (!card) return;
    const file = findById(card.dataset.id);
    if (!file) return;
    const action = actionEl?.dataset.action;
    if (!action) return;
    event.stopPropagation();
    if (action === "preview") openPreview(file);
    else if (action === "download") handleDownload(file);
    else if (action === "feature") handleFeature(file);
    else if (action === "delete") handleDelete(file);
  });
}
function bindToolbar() {
  const rerender = debounce(renderFiles, 200);
  $("#search-files").addEventListener("input", rerender);
  $("#filter-type").addEventListener("change", renderFiles);
  $("#sort-type").addEventListener("change", renderFiles);
  $("#btn-view-toggle").addEventListener("click", () => {
    const next = state.ui.viewMode === "grid" ? "list" : "grid";
    $("#view-toggle-icon").className = next === "grid" ? "fa fa-th-large" : "fa fa-list";
    setViewMode(next);
  });
}
function initFilesUI() {
  bindGrid();
  bindToolbar();
  $("#close-preview").addEventListener("click", closePreview);
  $("#preview-modal").addEventListener("click", (event) => {
    if (event.target === $("#preview-modal")) closePreview();
  });
  on("files:changed", renderFiles);
  on("users:changed", renderFiles);
  on("session:changed", () => {
    renderFiles();
    updateStats();
  });
  on("settings:changed", () => {
    renderFiles();
    updateStats();
  });
  on("viewmode:changed", renderFiles);
}

// assets/js/ui/uploadUI.js
var rows = /* @__PURE__ */ new Map();
function createRow(file) {
  const kind = fileKindOf(file.name);
  const el = document.createElement("div");
  el.className = "glass-card !rounded-xl px-4 py-3 flex items-center gap-3 !bg-white/5";
  el.innerHTML = `<i class="fa ${TYPE_ICON[kind] || TYPE_ICON.other} ${TYPE_COLOR[kind] || TYPE_COLOR.other}"></i>
    <div class="flex-1 min-w-0">
      <div class="text-sm text-slate-200 truncate">${escapeHtml(file.name)}
        <span class="text-xs text-slate-500">(${formatSize(file.size)})</span></div>
      <div class="w-full bg-slate-700/60 rounded-full h-1.5 mt-2">
        <div class="progbar h-1.5 rounded-full" style="width:0%"></div>
      </div>
    </div>
    <span class="text-xs text-slate-400 shrink-0 w-20 text-right">\u7B49\u5F85\u4E2D\u2026</span>`;
  $("#upload-status").appendChild(el);
  return { el, bar: el.querySelector(".progbar"), status: el.querySelector("span") };
}
function setProgress(file, percent, text, tone) {
  const row = rows.get(file);
  if (!row) return;
  row.bar.style.width = `${percent}%`;
  if (text) {
    row.status.textContent = text;
    row.status.className = "text-xs shrink-0 w-20 text-right " + (tone || "text-slate-400");
  }
}
async function handleFiles(fileList) {
  const files2 = Array.from(fileList || []);
  if (!files2.length) return;
  files2.forEach((file) => {
    if (file.size > LIMITS.maxFileSize) {
      toast(`\u300C${file.name}\u300D\u8D85\u8FC7 500MB \u4E0A\u9650\uFF0C\u5DF2\u8DF3\u8FC7`, "warn");
      return;
    }
    rows.set(file, createRow(file));
  });
  const uploaded = await uploadFiles(
    files2.filter((f) => f.size <= LIMITS.maxFileSize),
    {
      onStart: (file) => setProgress(file, 8, "\u51C6\u5907\u4E2D\u2026"),
      onProgress: (file, percent) => {
        const text = percent >= 100 ? "\u2713 \u5DF2\u4E0A\u4F20" : percent >= 75 ? "\u5199\u5165\u8BB0\u5F55\u2026" : "\u4E0A\u4F20\u4E2D\u2026";
        setProgress(file, percent, text, percent >= 100 ? "text-emerald-400" : "text-slate-400");
      },
      onDone: (file) => {
        setProgress(file, 100, "\u2713 \u5DF2\u4E0A\u4F20", "text-emerald-400");
        add(`\u4E0A\u4F20\u4E86\u300C${file.name}\u300D\uFF08${formatSize(file.size)}\uFF09`, "ok");
        setTimeout(() => {
          rows.get(file)?.el.remove();
          rows.delete(file);
        }, 1800);
      },
      onError: (file, err) => {
        setProgress(file, 100, "\u5931\u8D25", "text-red-400");
        add(`\u4E0A\u4F20\u300C${file.name}\u300D\u5931\u8D25\uFF1A${err.message}`, "err");
        toast(`\u300C${file.name}\u300D\u4E0A\u4F20\u5931\u8D25\uFF1A${err.message}`, "err");
      }
    }
  );
  updateStats();
  if (uploaded) toast(`\u5DF2\u6210\u529F\u4E0A\u4F20 ${uploaded} \u4E2A\u6587\u4EF6`, "ok");
}
function initUploadUI() {
  const dropArea = $("#drop-area");
  const input = $("#file-input");
  $("#btn-select").addEventListener("click", (event) => {
    event.stopPropagation();
    input.click();
  });
  dropArea.addEventListener("click", () => input.click());
  ["dragenter", "dragover", "dragleave", "drop"].forEach((name) => {
    dropArea.addEventListener(name, (event) => event.preventDefault());
  });
  dropArea.addEventListener("dragover", () => dropArea.classList.add("over"));
  dropArea.addEventListener("dragleave", () => dropArea.classList.remove("over"));
  dropArea.addEventListener("drop", (event) => {
    dropArea.classList.remove("over");
    handleFiles(event.dataTransfer.files);
  });
  input.addEventListener("change", () => {
    handleFiles(input.files);
    input.value = "";
  });
}

// assets/js/ui/dashboardUI.js
var latencyChart = null;
var availabilityChart = null;
var typeChart = null;
var LOG_COLORS = {
  info: "text-slate-300",
  ok: "text-emerald-300",
  warn: "text-amber-300",
  err: "text-red-300",
  sys: "text-indigo-300"
};
var CHART_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: { legend: { display: false } },
  scales: {
    y: {
      min: 0,
      max: 100,
      ticks: { stepSize: 25, color: "#64748b" },
      grid: { color: "rgba(255,255,255,.05)" }
    },
    x: { display: false }
  }
};
function ensureCharts() {
  if (latencyChart || typeof Chart === "undefined") return;
  const latencyCanvas = $("#chart-mem");
  if (latencyCanvas) {
    latencyChart = new Chart(latencyCanvas, {
      type: "line",
      data: {
        labels: [],
        datasets: [{
          label: "\u5EF6\u8FDF ms",
          data: [],
          borderColor: "#818cf8",
          borderWidth: 2,
          fill: true,
          backgroundColor: "rgba(99,102,241,.15)",
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 5
        }]
      },
      options: {
        ...CHART_OPTIONS,
        scales: {
          ...CHART_OPTIONS.scales,
          y: { ...CHART_OPTIONS.scales.y, max: 1e3, ticks: { color: "#64748b" } }
        }
      }
    });
  }
  const availabilityCanvas = $("#chart-cpu");
  if (availabilityCanvas) {
    availabilityChart = new Chart(availabilityCanvas, {
      type: "line",
      data: {
        labels: [],
        datasets: [{
          label: "\u53EF\u7528\u6027 %",
          data: [],
          borderColor: "#a78bfa",
          borderWidth: 2,
          fill: true,
          backgroundColor: "rgba(167,139,250,.15)",
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5
        }]
      },
      options: CHART_OPTIONS
    });
  }
  const typeCanvas = $("#chart-type");
  if (typeCanvas) {
    typeChart = new Chart(typeCanvas, {
      type: "doughnut",
      data: {
        labels: ["\u56FE\u7247", "\u89C6\u9891", "\u6587\u672C", "\u6587\u6863", "\u5176\u4ED6"],
        datasets: [{
          data: [0, 0, 0, 0, 0],
          backgroundColor: ["#818cf8", "#a78bfa", "#34d399", "#fbbf24", "#64748b"],
          borderWidth: 3,
          borderColor: "rgba(15,23,42,.9)"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { position: "bottom", labels: { color: "#cbd5e1" } } }
      }
    });
  }
}
function redrawCharts() {
  const latency = latencyData();
  const availability = availabilityData();
  const labels = latency.map((_, i) => String(i));
  if (latencyChart) {
    latencyChart.data.labels = labels;
    latencyChart.data.datasets[0].data = latency;
    latencyChart.update("none");
  }
  if (availabilityChart) {
    availabilityChart.data.labels = labels;
    availabilityChart.data.datasets[0].data = availability;
    availabilityChart.update("none");
  }
  if (typeChart) {
    const dist = typeDistribution();
    typeChart.data.datasets[0].data = [dist.image, dist.video, dist.text, dist.doc, dist.other];
    typeChart.update("none");
  }
}
function renderMetrics() {
  const m = state.metrics;
  $("#dash-uptime").textContent = formatDuration(Date.now() - m.startedAt);
  $("#dash-mem").textContent = m.ready ? `${m.latency} ms` : m.status === "\u6B63\u5728\u8FDE\u63A5\u2026" ? "\u8FDE\u63A5\u4E2D" : "\u79BB\u7EBF";
  $("#dash-mem-bar").style.width = `${m.ready ? Math.min(100, Math.max(8, 100 - m.latency / 10)) : 8}%`;
  $("#dash-cpu").textContent = m.status;
  $("#dash-cpu").className = "text-xl xl:text-2xl font-bold mt-2 " + (m.ready ? "text-emerald-400" : "text-red-400");
  $("#dash-cpu-bar").style.width = m.ready ? "100%" : "15%";
  const { totalSize } = stats();
  const percent = Math.min(100, Math.round(totalSize / LIMITS.storageQuota * 100));
  $("#dash-disk").textContent = `${formatSize(totalSize)} / 1 GB`;
  $("#dash-disk-bar").style.width = `${percent}%`;
  $("#dash-net").textContent = m.ready ? `${m.latency} ms` : "-";
  $("#dash-req").textContent = m.requests;
  $("#dash-online").textContent = m.online;
  $("#dash-fcount").textContent = state.files.length;
  $("#dash-role").textContent = state.session ? roleLabel(state.session.role) : "\u6E38\u5BA2";
  $("#dash-refresh").textContent = "\u66F4\u65B0\u4E8E " + formatClock();
}
function renderLogs() {
  const box = $("#log-list");
  if (!box) return;
  box.innerHTML = (state.logs || []).map(
    (log) => `<div class="flex gap-2 leading-relaxed">
        <span class="text-slate-600 shrink-0">[${escapeHtml(log.t)}]</span>
        <span class="${LOG_COLORS[log.type] || LOG_COLORS.info} break-all">${escapeHtml(log.msg)}</span>
      </div>`
  ).join("");
  box.scrollTop = box.scrollHeight;
}
function renderDashboard() {
  ensureCharts();
  renderMetrics();
  redrawCharts();
  renderLogs();
}
function tickUptime() {
  const el = $("#dash-uptime");
  if (!el) return;
  el.textContent = formatDuration(Date.now() - state.metrics.startedAt);
}
function initDashboardUI() {
  on("metrics:changed", () => {
    if (state.ui.view !== "dashboard") return;
    renderMetrics();
    redrawCharts();
  });
  on("logs:changed", () => {
    if (state.ui.view !== "dashboard") return;
    renderLogs();
  });
  on("files:changed", () => {
    if (state.ui.view !== "dashboard") return;
    renderMetrics();
    redrawCharts();
  });
  const btnClear = $("#btn-clear-logs");
  if (btnClear) {
    btnClear.addEventListener("click", async () => {
      if (!window.confirm("\u786E\u5B9A\u8981\u5220\u9664\u6570\u636E\u5E93\u4E2D\u5168\u90E8\u8FD0\u884C\u65E5\u5FD7\u5417\uFF1F\u6B64\u64CD\u4F5C\u5BF9\u6240\u6709\u7528\u6237\u751F\u6548\uFF0C\u4E0D\u53EF\u6062\u590D\u3002")) return;
      try {
        await clearAll();
        toast("\u5DF2\u6E05\u7A7A\u5168\u90E8\u8FD0\u884C\u65E5\u5FD7", "ok");
      } catch (err) {
        toast("\u6E05\u7A7A\u5931\u8D25\uFF1A" + err.message, "err");
      }
    });
  }
}

// assets/js/ui/usersUI.js
var resetTarget = "";
function roleTag(role) {
  if (role === ROLE.SUPER) {
    return '<span class="tag bg-amber-500/15 text-amber-300 border border-amber-500/20"><i class="fa fa-crown mr-1"></i>\u8D85\u7EA7\u7BA1\u7406\u5458</span>';
  }
  if (role === ROLE.ADMIN) {
    return '<span class="tag bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">\u666E\u901A\u7BA1\u7406\u5458</span>';
  }
  return '<span class="tag bg-slate-500/15 text-slate-300 border border-slate-500/20">\u666E\u901A\u7528\u6237</span>';
}
function rowHtml(user) {
  const isSelf = state.session?.username === user.username;
  const actions = [];
  if (canResetPassword(user, state.session)) {
    actions.push(`<button data-action="reset" data-username="${escapeHtml(user.username)}"
      class="mr-2 text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition">
      <i class="fa fa-undo"></i> \u91CD\u7F6E\u5BC6\u7801</button>`);
  }
  if (canChangeRole(user, state.session)) {
    const toAdmin = user.role !== ROLE.ADMIN;
    actions.push(`<button data-action="role" data-username="${escapeHtml(user.username)}" data-role="${toAdmin ? ROLE.ADMIN : ROLE.USER}"
      class="mr-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 transition">
      <i class="fa ${toAdmin ? "fa-arrow-up" : "fa-arrow-down"}"></i> ${toAdmin ? "\u8BBE\u4E3A\u7BA1\u7406\u5458" : "\u964D\u4E3A\u666E\u901A\u7528\u6237"}</button>`);
  }
  if (canDeleteUser(user, state.session)) {
    actions.push(`<button data-action="delete" data-username="${escapeHtml(user.username)}"
      class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 transition">
      <i class="fa fa-trash-o"></i> \u5220\u9664</button>`);
  }
  return `<tr class="border-b border-white/5 hover:bg-white/5 transition">
    <td class="px-5 py-3.5">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-full ${user.role === ROLE.SUPER ? "bg-gradient-to-br from-amber-400 to-orange-500" : "bg-gradient-to-br from-indigo-500 to-purple-500"} flex items-center justify-center text-white text-xs"><i class="fa fa-user"></i></div>
        <div>
          <div class="text-slate-100 font-medium">${escapeHtml(user.username)}${isSelf ? '<span class="ml-2 text-xs text-indigo-300">(\u6211)</span>' : ""}</div>
          <div class="text-xs text-slate-500 md:hidden">${escapeHtml(user.createdAt)}</div>
        </div>
      </div>
    </td>
    <td class="px-5 py-3.5">${roleTag(user.role)}</td>
    <td class="px-5 py-3.5 hidden md:table-cell text-slate-500 text-xs">${escapeHtml(user.createdAt)}</td>
    <td class="px-5 py-3.5 text-right whitespace-nowrap">
      ${actions.length ? actions.join("") : '<span class="text-xs text-slate-600">\u2014</span>'}
    </td>
  </tr>`;
}
function renderUsers() {
  const tbody = $("#user-list");
  if (!tbody) return;
  const addBtn = $("#btn-add-user");
  addBtn.classList.toggle("hidden", !canCreateAdmin(state.session));
  const list4 = listVisibleUsers();
  tbody.innerHTML = list4.length ? list4.map(rowHtml).join("") : '<tr><td colspan="4" class="px-5 py-10 text-center text-slate-500 text-sm">\u6682\u65E0\u53EF\u7BA1\u7406\u7684\u8D26\u53F7</td></tr>';
}
function bindTable() {
  $("#user-list").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const username = button.dataset.username;
    if (button.dataset.action === "reset") {
      resetTarget = username;
      $("#reset-target").textContent = username;
      $("#reset-pass").value = "";
      hideError("reset-err");
      open("reset-modal");
      return;
    }
    if (button.dataset.action === "role") {
      const role = button.dataset.role;
      const label = role === ROLE.ADMIN ? "\u7BA1\u7406\u5458" : "\u666E\u901A\u7528\u6237";
      if (!confirm(`\u786E\u5B9A\u628A\u300C${username}\u300D\u8BBE\u4E3A${label}\u5417\uFF1F`)) return;
      try {
        await setRole(username, role);
        toast(`\u5DF2\u8BBE\u4E3A${label}`, "ok");
        add(`\u628A\u300C${username}\u300D\u8BBE\u4E3A${label}`, "warn");
      } catch (err) {
        toast("\u64CD\u4F5C\u5931\u8D25\uFF1A" + err.message, "err");
      }
      return;
    }
    if (button.dataset.action === "delete") {
      if (!confirm(`\u786E\u5B9A\u5220\u9664\u7528\u6237\u300C${username}\u300D\u5417\uFF1F\u5176\u4E0A\u4F20\u7684\u6587\u4EF6\u4ECD\u4F1A\u4FDD\u7559\u3002`)) return;
      try {
        await removeUser2(username);
        toast("\u8D26\u53F7\u5DF2\u5220\u9664", "ok");
        add(`\u5220\u9664\u8D26\u53F7\u300C${username}\u300D`, "warn");
      } catch (err) {
        toast("\u5220\u9664\u5931\u8D25\uFF1A" + err.message, "err");
      }
    }
  });
}
async function submitAddUser() {
  hideError("au-err");
  const username = $("#au-user").value.trim();
  const password = $("#au-pass").value;
  try {
    await createAdmin2(username, password);
    close("add-user-modal");
    toast(`\u5DF2\u521B\u5EFA\u7BA1\u7406\u5458\uFF1A${username}`, "ok");
    add(`\u65B0\u589E\u7BA1\u7406\u5458\u300C${username}\u300D`, "ok");
  } catch (err) {
    showError("au-err", err.message);
  }
}
async function submitReset2() {
  hideError("reset-err");
  const password = $("#reset-pass").value;
  try {
    await resetPassword2(resetTarget, password);
    close("reset-modal");
    toast(`\u5DF2\u91CD\u7F6E\u300C${resetTarget}\u300D\u7684\u5BC6\u7801`, "ok");
    add(`\u91CD\u7F6E\u4E86\u300C${resetTarget}\u300D\u7684\u5BC6\u7801`, "warn");
  } catch (err) {
    showError("reset-err", err.message);
  }
}
function initUsersUI() {
  bindTable();
  $("#btn-add-user").addEventListener("click", () => {
    $("#au-user").value = "";
    $("#au-pass").value = "";
    hideError("au-err");
    open("add-user-modal");
  });
  $("#cancel-au").addEventListener("click", () => close("add-user-modal"));
  $("#confirm-au").addEventListener("click", submitAddUser);
  $("#cancel-reset").addEventListener("click", () => close("reset-modal"));
  $("#confirm-reset").addEventListener("click", submitReset2);
  on("users:changed", renderUsers);
  on("session:changed", renderUsers);
}

// assets/js/ui/navAdminUI.js
function renderNavList() {
  const box = $("#nav-list");
  if (!box) return;
  const links = state.settings.navLinks || [];
  if (!links.length) {
    box.innerHTML = '<div class="px-5 py-8 text-center text-slate-500 text-sm">\u6682\u65E0\u81EA\u5B9A\u4E49\u5BFC\u822A\uFF0C\u6DFB\u52A0\u540E\u663E\u793A\u5728\u9876\u90E8\u5BFC\u822A\u680F</div>';
    return;
  }
  box.innerHTML = links.map(
    (link, index) => `<div class="px-5 py-3.5 flex items-center gap-3">
        <i class="fa ${escapeHtml(link.icon || "fa-link")} text-indigo-400 w-6"></i>
        <div class="flex-1 min-w-0">
          <div class="text-slate-200 font-medium">${escapeHtml(link.name)}</div>
          <div class="text-xs text-slate-500 truncate">${escapeHtml(link.url)}</div>
        </div>
        <button data-remove-index="${index}"
          class="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 transition">
          <i class="fa fa-trash-o"></i> \u5220\u9664</button>
      </div>`
  ).join("");
}
async function addNav() {
  const name = $("#nav-name").value.trim();
  const url = $("#nav-url").value.trim();
  const icon = $("#nav-icon").value.trim() || "fa-link";
  if (!name) return toast("\u8BF7\u8F93\u5165\u6309\u94AE\u540D\u79F0", "warn");
  if (!url) return toast("\u8BF7\u8F93\u5165\u94FE\u63A5\u5730\u5740\uFF08\u5982 about.html \u6216 https://\u2026\uFF09", "warn");
  try {
    await addNavLink({ name, url, icon, target: "_self" });
    ["#nav-name", "#nav-url", "#nav-icon"].forEach((sel) => $(sel).value = "");
    toast("\u5BFC\u822A\u5DF2\u6DFB\u52A0", "ok");
    add(`\u65B0\u589E\u5BFC\u822A\u300C${name}\u300D`, "ok");
  } catch (err) {
    toast("\u6DFB\u52A0\u5931\u8D25\uFF1A" + err.message, "err");
  }
}
async function removeNav(index) {
  if (!confirm("\u786E\u5B9A\u5220\u9664\u8BE5\u5BFC\u822A\u6309\u94AE\u5417\uFF1F")) return;
  try {
    await removeNavLink(index);
    toast("\u5BFC\u822A\u5DF2\u5220\u9664", "ok");
  } catch (err) {
    toast("\u5220\u9664\u5931\u8D25\uFF1A" + err.message, "err");
  }
}
function initNavAdminUI() {
  $("#btn-add-nav").addEventListener("click", addNav);
  $("#nav-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-index]");
    if (button) removeNav(Number(button.dataset.removeIndex));
  });
  on("settings:changed", renderNavList);
  on("session:changed", renderNavList);
}

// assets/js/ui/settingsUI.js
function renderSettings() {
  renderAccount();
  const box = $("#preset-bgs");
  if (!box) return;
  const current = effectiveBg();
  box.innerHTML = PRESET_BGS.map(
    (preset) => `<div class="preset-bg${current === preset.css ? " sel" : ""}"
        data-preset="${escapeHtml(preset.css)}" title="${escapeHtml(preset.name)}"
        style="background:${preset.css}">
        <div class="absolute bottom-0 inset-x-0 text-[10px] text-white/80 bg-black/30 px-2 py-1 backdrop-blur">${escapeHtml(preset.name)}</div>
      </div>`
  ).join("");
  $("#btn-bg-global").classList.toggle("hidden", !isSuper(state.session));
  renderAvatarPreview();
}
function renderAccount() {
  const s = state.session;
  const nameEl = $("#settings-username");
  const roleEl = $("#settings-role");
  const textEl = $("#settings-avatar-text");
  const imgEl = $("#settings-avatar-img");
  if (!s?.uid) {
    if (imgEl) {
      imgEl.classList.add("hidden");
      imgEl.removeAttribute("src");
    }
    if (textEl) {
      textEl.textContent = "?";
      textEl.classList.remove("hidden");
    }
    return;
  }
  if (nameEl) nameEl.textContent = s.username || "";
  if (roleEl) {
    roleEl.textContent = roleShort(s.role);
    roleEl.className = `text-xs mt-0.5 ${isSuper(s) ? "text-amber-300" : isAdmin(s) ? "text-indigo-300" : "text-slate-400"}`;
  }
  if (textEl) textEl.textContent = (s.username || "?").slice(0, 1).toUpperCase();
  if (imgEl) {
    const url = getAvatarUrl(s.uid);
    if (!url) {
      imgEl.classList.add("hidden");
      imgEl.removeAttribute("src");
      textEl && textEl.classList.remove("hidden");
      return;
    }
    imgEl.onerror = () => {
      imgEl.classList.add("hidden");
      textEl && textEl.classList.remove("hidden");
    };
    imgEl.onload = () => {
      imgEl.classList.remove("hidden");
      textEl && textEl.classList.add("hidden");
    };
    imgEl.src = url;
  }
}
function renderAvatarPreview() {
  const s = state.session;
  const img = $("#avatar-img");
  const fb = $("#avatar-fallback");
  if (!img || !fb) return;
  if (!s?.uid) {
    img.classList.add("hidden");
    img.removeAttribute("src");
    fb.classList.remove("hidden");
    fb.textContent = "?";
    return;
  }
  fb.textContent = (s.username || "?").slice(0, 1).toUpperCase();
  const url = getAvatarUrl(s.uid);
  if (!url) {
    img.classList.add("hidden");
    img.removeAttribute("src");
    fb.classList.remove("hidden");
    return;
  }
  img.onerror = () => {
    img.classList.add("hidden");
    fb.classList.remove("hidden");
  };
  img.onload = () => {
    img.classList.remove("hidden");
    fb.classList.add("hidden");
  };
  img.src = url;
}
var crop = { img: null, view: 280, scale: 1, ox: 0, oy: 0, minScale: 1, maxScale: 3, dragging: false };
function cropClamp() {
  const w = crop.img.width * crop.scale;
  const h = crop.img.height * crop.scale;
  crop.ox = w <= crop.view ? (crop.view - w) / 2 : Math.min(0, Math.max(crop.view - w, crop.ox));
  crop.oy = h <= crop.view ? (crop.view - h) / 2 : Math.min(0, Math.max(crop.view - h, crop.oy));
}
function applyCrop() {
  const img = $("#crop-img");
  if (!img || !crop.img) return;
  img.style.width = crop.img.width * crop.scale + "px";
  img.style.height = crop.img.height * crop.scale + "px";
  img.style.left = crop.ox + "px";
  img.style.top = crop.oy + "px";
  const zoom = $("#crop-zoom");
  if (zoom) zoom.value = crop.scale;
  const val = $("#crop-zoom-val");
  if (val) val.textContent = crop.scale.toFixed(1) + "\xD7";
}
function openCropModal(file) {
  readImage(file).then((img) => {
    crop.img = img;
    open("avatar-crop-modal");
    const stage = $("#crop-stage");
    crop.view = stage ? stage.clientWidth || 280 : 280;
    const contain = crop.view / Math.max(img.width, img.height);
    const cover = crop.view / Math.min(img.width, img.height);
    crop.minScale = contain;
    crop.maxScale = cover * 3;
    crop.scale = cover;
    crop.ox = (crop.view - img.width * crop.scale) / 2;
    crop.oy = (crop.view - img.height * crop.scale) / 2;
    const zoom = $("#crop-zoom");
    if (zoom) {
      zoom.min = crop.minScale;
      zoom.max = crop.maxScale;
    }
    const cropImg = $("#crop-img");
    cropImg.src = img.src;
    applyCrop();
  }).catch((err) => toast(err.message, "err"));
}
function closeCropModal() {
  close("avatar-crop-modal");
  crop.img = null;
}
function bindCropEvents() {
  const stage = $("#crop-stage");
  const img = $("#crop-img");
  const zoom = $("#crop-zoom");
  if (!stage || !img) return;
  let startX = 0, startY = 0, startOx = 0, startOy = 0;
  stage.addEventListener("pointerdown", (e) => {
    if (!crop.img) return;
    crop.dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startOx = crop.ox;
    startOy = crop.oy;
    stage.setPointerCapture?.(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!crop.dragging) return;
    crop.ox = startOx + (e.clientX - startX);
    crop.oy = startOy + (e.clientY - startY);
    cropClamp();
    applyCrop();
  });
  const endDrag = () => {
    crop.dragging = false;
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  const applyScale = (next) => {
    if (!crop.img) return;
    next = Math.min(crop.maxScale, Math.max(crop.minScale, next));
    const cx = crop.ox + crop.img.width * crop.scale / 2;
    const cy = crop.oy + crop.img.height * crop.scale / 2;
    crop.scale = next;
    crop.ox = cx - crop.img.width * next / 2;
    crop.oy = cy - crop.img.height * next / 2;
    cropClamp();
    applyCrop();
  };
  if (zoom) {
    const onZoom = () => applyScale(parseFloat(zoom.value) || crop.minScale);
    zoom.addEventListener("input", onZoom);
    zoom.addEventListener("change", onZoom);
  }
  const zoomIn = $("#crop-zoom-in");
  const zoomOut = $("#crop-zoom-out");
  if (zoomIn) zoomIn.addEventListener("click", () => applyScale(crop.scale + 0.1));
  if (zoomOut) zoomOut.addEventListener("click", () => applyScale(crop.scale - 0.1));
  $("#crop-cancel").addEventListener("click", closeCropModal);
  $("#crop-ok").addEventListener("click", confirmCrop);
  const cropModal = $("#avatar-crop-modal");
  if (cropModal) cropModal.addEventListener("click", (e) => {
    if (e.target === cropModal) closeCropModal();
  });
}
async function confirmCrop() {
  if (!crop.img) return;
  try {
    const { blob, dataUrl } = await exportCropped(crop.img, {
      view: crop.view,
      scale: crop.scale,
      ox: crop.ox,
      oy: crop.oy
    });
    await uploadBlob(blob, dataUrl);
    const img = $("#avatar-img");
    const fb = $("#avatar-fallback");
    if (img) {
      img.src = dataUrl;
      img.classList.remove("hidden");
    }
    if (fb) fb.classList.add("hidden");
    closeCropModal();
    renderAccount();
    renderAvatarPreview();
    toast("\u5934\u50CF\u5DF2\u66F4\u65B0", "ok");
    emit("avatar:changed", state.session);
  } catch (err) {
    toast(err.message, "err");
  }
}
async function clearAvatar() {
  try {
    await removeCurrent();
    [["#avatar-img", "#avatar-fallback"], ["#settings-avatar-img", "#settings-avatar-text"]].forEach(([imgId, textId]) => {
      const im = $(imgId);
      const tx = $(textId);
      if (im) {
        im.classList.add("hidden");
        im.removeAttribute("src");
      }
      if (tx) tx.classList.remove("hidden");
    });
    emit("avatar:changed", state.session);
    toast("\u5DF2\u6062\u590D\u9ED8\u8BA4\u5934\u50CF", "ok");
  } catch (err) {
    toast(err.message, "err");
  }
}
function applyPersonal(value, hint) {
  try {
    setUserBg(value);
    applyBackground();
    renderSettings();
    if (hint) toast(hint, "ok");
  } catch (err) {
    toast(err.message, "err");
  }
}
async function handleBgFile(file) {
  if (!file) return;
  try {
    const result = await readBackgroundImage(file);
    applyPersonal(result.dataUrl, result.compressed ? `\u80CC\u666F\u5DF2\u4F18\u5316\u4E3A ${result.width}\xD7${result.height} \u5E76\u5E94\u7528` : "\u80CC\u666F\u5DF2\u5E94\u7528");
  } catch (err) {
    toast(err.message, "err");
  }
}
async function setAsGlobal() {
  const value = effectiveBg();
  try {
    await setGlobalBg(value);
    toast("\u5DF2\u8BBE\u4E3A\u5168\u5C40\u80CC\u666F\uFF0C\u6240\u6709\u8BBF\u5BA2\u53EF\u89C1", "ok");
    add("\u66F4\u65B0\u4E86\u5168\u5C40\u80CC\u666F", "ok");
    renderSettings();
  } catch (err) {
    toast(err.message, "err");
  }
}
function initSettingsUI() {
  const drop = $("#bg-drop");
  const input = $("#bg-input");
  $("#btn-bg-select").addEventListener("click", (event) => {
    event.stopPropagation();
    input.click();
  });
  drop.addEventListener("click", () => input.click());
  ["dragenter", "dragover", "dragleave", "drop"].forEach((name) => {
    drop.addEventListener(name, (event) => event.preventDefault());
  });
  drop.addEventListener("dragover", () => drop.classList.add("over"));
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (event) => {
    drop.classList.remove("over");
    handleBgFile(event.dataTransfer.files[0]);
  });
  input.addEventListener("change", () => {
    handleBgFile(input.files[0]);
    input.value = "";
  });
  $("#preset-bgs").addEventListener("click", (event) => {
    const preset = event.target.closest("[data-preset]");
    if (preset) applyPersonal(preset.dataset.preset, "\u4E3B\u9898\u5DF2\u5207\u6362");
  });
  $("#btn-bg-clear").addEventListener("click", () => {
    clearUserBg();
    applyBackground();
    renderSettings();
    toast("\u5DF2\u6062\u590D\u9ED8\u8BA4\u80CC\u666F", "ok");
  });
  $("#btn-bg-global").addEventListener("click", setAsGlobal);
  const avatarInput = $("#avatar-input");
  const avatarSelect = $("#btn-avatar-select");
  if (avatarSelect && avatarInput) {
    avatarSelect.addEventListener("click", () => avatarInput.click());
    avatarInput.addEventListener("change", () => {
      openCropModal(avatarInput.files[0]);
      avatarInput.value = "";
    });
  }
  bindCropEvents();
  const avatarClear = $("#btn-avatar-clear");
  if (avatarClear) avatarClear.addEventListener("click", clearAvatar);
  on("settings:changed", () => {
    applyBackground();
    renderSettings();
  });
  on("session:changed", () => {
    applyBackground();
    renderSettings();
  });
}

// assets/js/data/messageRepo.js
var TABLE5 = T.messages;
async function recent2(limit = 10) {
  countRequest();
  const { data, error } = await db.from(TABLE5).select("id, sender, sender_id, content, created_at").order("created_at", { ascending: false }).limit(limit);
  if (error) {
    console.warn("[messageRepo] \u6D88\u606F\u8BFB\u53D6\u5931\u8D25:", error.message);
    return [];
  }
  return (data || []).reverse();
}
async function insert2({ sender, senderId, content }) {
  countRequest();
  const { error } = await db.from(TABLE5).insert({ sender, sender_id: senderId, content });
  if (error) throw new Error("\u6D88\u606F\u53D1\u9001\u5931\u8D25\uFF1A" + error.message);
}
async function remove(id) {
  countRequest();
  const { error } = await db.from(TABLE5).delete().eq("id", id);
  if (error) throw new Error("\u5220\u9664\u6D88\u606F\u5931\u8D25\uFF1A" + error.message);
}
function subscribe2(onInsert) {
  const channel = db.channel("messages-realtime").on(
    "postgres_changes",
    { event: "INSERT", schema: "public", table: TABLE5 },
    (payload) => onInsert(payload.new)
  ).subscribe();
  return () => db.removeChannel(channel);
}

// assets/js/services/chatService.js
var messages = [];
var unsubscribe2 = null;
var listeners2 = /* @__PURE__ */ new Set();
function emitChange() {
  listeners2.forEach((fn) => fn(messages));
}
function trimLocal() {
  if (messages.length > LIMITS.chatLimit) {
    messages.splice(0, messages.length - LIMITS.chatLimit);
  }
}
function listMessages() {
  return messages;
}
function isValid(row) {
  return !!row && String(row.content || "").trim().length > 0;
}
function onChange(fn) {
  listeners2.add(fn);
  return () => listeners2.delete(fn);
}
async function pull2() {
  messages = (await recent2(LIMITS.chatLimit)).filter(isValid);
  emitChange();
  return messages;
}
async function send(text) {
  const session = state.session;
  if (!session) throw new Error("\u8BF7\u5148\u767B\u5F55\u540E\u518D\u53D1\u8A00");
  const content = String(text || "").trim();
  if (!content) return;
  await insert2({
    sender: session.username,
    senderId: session.uid,
    content
  });
  messages.push({
    id: null,
    sender: session.username,
    sender_id: session.uid,
    content,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  });
  trimLocal();
  emitChange();
}
function handleIncoming(row) {
  if (!isValid(row)) return;
  const mine = state.session && row.sender_id === state.session.uid;
  if (mine) {
    const idx = messages.findIndex(
      (m) => m.content === row.content && m.sender === row.sender
    );
    if (idx >= 0) {
      messages[idx] = row;
      emitChange();
      return;
    }
  }
  messages.push(row);
  trimLocal();
  emitChange();
}
function subscribe3() {
  if (unsubscribe2) return unsubscribe2;
  unsubscribe2 = subscribe2(handleIncoming);
  return unsubscribe2;
}
async function removeMessage(id) {
  await remove(id);
  messages = messages.filter((m) => m.id !== id);
  emitChange();
}

// assets/js/ui/chatUI.js
var AVATAR_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#f97316"];
function colorOf(name) {
  let h = 0;
  for (const c of String(name || "")) h = h * 31 + c.charCodeAt(0) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
function clock(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toTimeString().slice(0, 5);
}
function isMine(row) {
  const s = state.session;
  if (!s) return false;
  return row.sender_id === s.uid || row.sender === s.username;
}
function canDelete(row) {
  const s = state.session;
  if (!s) return false;
  if (row.sender_id === s.uid) return true;
  if (isSuper(s)) return true;
  if (isAdmin(s)) {
    const target = state.users.find((u) => u.uid === row.sender_id);
    return target ? target.role !== "super" : true;
  }
  return false;
}
function render() {
  const box = $("#chat-messages");
  if (!box) return;
  const list4 = listMessages().filter((r) => String(r.content || "").trim().length > 0);
  if (!list4.length) {
    box.innerHTML = '<div class="chat-empty"><i class="fa fa-comments-o mb-2 block text-2xl opacity-50"></i>\u8FD8\u6CA1\u6709\u6D88\u606F\uFF0C\u6765\u8BF4\u7B2C\u4E00\u53E5\u5427</div>';
    return;
  }
  box.innerHTML = list4.map((row) => {
    const mine = isMine(row);
    const delAllowed = canDelete(row);
    const name = row.sender || "\u533F\u540D";
    const fallback = escapeHtml(name.slice(0, 1).toUpperCase());
    const color = colorOf(name);
    const avatarUrl2 = getAvatarUrl(row.sender_id);
    const avatarImg = avatarUrl2 ? `<img class="chat-avatar-img" src="${avatarUrl2}" alt="" onerror="this.remove()">` : "";
    const del = delAllowed && row.id ? `<button class="chat-del" data-del="${escapeHtml(row.id)}"><i class="fa fa-trash-o"></i> \u5220\u9664</button>` : "";
    return `<div class="chat-row${mine ? " mine" : ""}">
        <div class="chat-avatar" style="background:${color}">${fallback}${avatarImg}</div>
        <div class="chat-main">
          <div class="chat-meta"><span>${escapeHtml(name)}</span><span>${escapeHtml(clock(row.created_at))}</span></div>
          <div class="chat-bubble">${escapeHtml(row.content)}</div>
          ${del}
        </div>
      </div>`;
  }).join("");
  box.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await removeMessage(btn.dataset.del);
        toast("\u6D88\u606F\u5DF2\u5220\u9664", "ok");
      } catch (err) {
        toast(err.message, "err");
      }
    });
  });
  box.scrollTop = box.scrollHeight;
}
async function send2() {
  const input = $("#chat-input");
  if (!input) return;
  const text = input.value;
  if (!text.trim()) return;
  try {
    await send(text);
    input.value = "";
  } catch (err) {
    toast(err.message, "err");
  }
}
function initChatUI() {
  const sendBtn = $("#btn-chat-send");
  const input = $("#chat-input");
  if (sendBtn) sendBtn.addEventListener("click", send2);
  if (input) input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") send2();
  });
  onChange(render);
  subscribe3();
  pull2().then(render).catch(() => render());
}
function renderChatView() {
  pull2().then(render).catch(() => render());
}

// assets/js/ui/serverUI.js
var SUPABASE2 = SUPABASE;
var MAP_FILE = ".folder-map.json";
var HIDDEN = [".keep", MAP_FILE];
var SYSTEM_DIRS = { [SUPABASE2.avatarFolder + "/"]: "\u7528\u6237\u5934\u50CF" };
var items = [];
var dirMap = {};
function selectedBucket() {
  const sel = $("#server-bucket");
  const key = sel?.value || SUPABASE.serverBuckets[0].key;
  const found = SUPABASE.serverBuckets.find((b) => b.key === key) || SUPABASE.serverBuckets[0];
  return found;
}
function prefix() {
  const raw = ($("#server-prefix")?.value || "").trim();
  return raw && !raw.endsWith("/") ? raw + "/" : raw;
}
function parentPrefix() {
  const p = prefix();
  if (!p) return "";
  const parts = p.split("/").filter(Boolean);
  parts.pop();
  return parts.length ? parts.join("/") + "/" : "";
}
function bucketUrl(bucket, path, obj) {
  const base = `${SUPABASE2.url}/storage/v1/object/public/${bucket}/${encodeURIComponent(path)}`;
  const stamp = obj?.updated_at || obj?.metadata?.lastModified || obj?.metadata?.eTag || "";
  return stamp ? `${base}?v=${encodeURIComponent(stamp)}` : base;
}
async function loadMap(bucket) {
  const { data, error } = await db.storage.from(bucket).download(MAP_FILE);
  if (error || !data) {
    if (error) console.warn("[serverUI] \u8BFB\u53D6\u6620\u5C04\u5931\u8D25:", error.message);
    return {};
  }
  try {
    return JSON.parse(await data.text()) || {};
  } catch (e) {
    console.warn("[serverUI] \u89E3\u6790\u6620\u5C04\u5931\u8D25:", e.message);
    return {};
  }
}
async function saveMap(bucket, map) {
  const body = new Blob([JSON.stringify(map, null, 2)], { type: "application/json" });
  await db.storage.from(bucket).upload(MAP_FILE, body, { upsert: true });
}
function displayName(relPath) {
  if (dirMap[relPath]) return dirMap[relPath];
  if (SYSTEM_DIRS[relPath]) return SYSTEM_DIRS[relPath];
  const base = relPath.replace(/\/$/, "");
  for (const [k, v] of Object.entries(dirMap)) {
    if (k.replace(/\/$/, "") === base) return v;
  }
  for (const [k, v] of Object.entries(SYSTEM_DIRS)) {
    if (k.replace(/\/$/, "") === base) return v;
  }
  return base;
}
async function refresh(useCachedMap = true) {
  const box = $("#server-list");
  const empty = $("#server-empty");
  const summary = $("#server-summary");
  if (!box) return;
  const { key, name } = selectedBucket();
  const bucket = SUPABASE2.buckets[key];
  const pfx = prefix();
  if (useCachedMap) dirMap = await loadMap(bucket);
  const { data, error } = await db.storage.from(bucket).list(pfx, { limit: 500 });
  if (error) {
    toast("\u8BFB\u53D6\u6587\u4EF6\u5939\u5931\u8D25\uFF1A" + error.message, "err");
    return;
  }
  items = (data || []).filter((o) => !HIDDEN.includes(o.name));
  const isDirItem = (o) => o.metadata == null || o.id == null;
  const files2 = items.filter((o) => !isDirItem(o));
  const dirs = items.filter((o) => isDirItem(o));
  if (summary) {
    summary.textContent = `${name} \xB7 ${files2.length} \u4E2A\u6587\u4EF6${dirs.length ? ` \xB7 ${dirs.length} \u4E2A\u6587\u4EF6\u5939` : ""}`;
  }
  const upBtn = $("#btn-server-up");
  if (upBtn) upBtn.disabled = !pfx;
  if (upBtn) upBtn.classList.toggle("opacity-40", !pfx);
  if (!items.length) {
    box.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");
  box.innerHTML = items.map((o) => {
    const isDir = o.metadata == null || o.id == null;
    const clean = String(o.name || "").replace(/\/+$/, "");
    const rel = isDir ? pfx + clean + "/" : pfx + clean;
    const label = escapeHtml(displayName(rel));
    const size = isDir ? "" : formatSize(o.metadata?.size || 0);
    const icon = isDir ? "fa-folder" : "fa-file-o";
    const clickable = isDir ? "cursor-pointer" : "";
    const actions = isDir ? `<button class="btn-ghost !py-1.5 !px-3 text-xs text-red-300 hover:!bg-red-500/20" data-del-dir="${escapeHtml(rel)}"><i class="fa fa-trash"></i></button>` : `<a class="btn-ghost !py-1.5 !px-3 text-xs" href="${bucketUrl(bucket, rel, o)}" target="_blank" rel="noopener">\u67E5\u770B</a>
           <button class="btn-ghost !py-1.5 !px-3 text-xs text-red-300 hover:!bg-red-500/20" data-del="${escapeHtml(rel)}"><i class="fa fa-trash"></i></button>`;
    return `<div class="flex items-center gap-3 px-5 py-3">
        <i class="fa ${icon} ${isDir ? "text-amber-400" : "text-slate-400"}"></i>
        <div class="flex-1 min-w-0 ${clickable}" ${isDir ? `data-dir="${escapeHtml(rel)}"` : ""}>
          <div class="text-sm text-slate-200 truncate">${label}</div>
          <div class="text-[11px] text-slate-500 truncate">${escapeHtml(rel)}${size ? ` \xB7 ${size}` : ""}${isDir ? " \xB7 \u70B9\u51FB\u8FDB\u5165" : ""}</div>
        </div>
        ${actions}
      </div>`;
  }).join("");
  box.querySelectorAll("[data-dir]").forEach((el) => {
    el.addEventListener("click", () => {
      $("#server-prefix").value = el.dataset.dir;
      refresh();
    });
  });
  box.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => removeObject2(btn.dataset.del));
  });
  box.querySelectorAll("[data-del-dir]").forEach((btn) => {
    btn.addEventListener("click", () => removeDir(btn.dataset.delDir));
  });
}
async function removeObject2(fullPath) {
  if (!fullPath) return;
  if (!confirm("\u786E\u5B9A\u5220\u9664\u300C" + displayName(fullPath) + "\u300D\u5417\uFF1F")) return;
  const bucket = SUPABASE2.buckets[selectedBucket().key];
  const { error } = await db.storage.from(bucket).remove([fullPath]);
  if (error) {
    toast("\u5220\u9664\u5931\u8D25\uFF1A" + error.message, "err");
    return;
  }
  toast("\u5DF2\u5220\u9664", "ok");
  refresh();
}
async function collectDir(bucket, dirRel) {
  const { data } = await db.storage.from(bucket).list(dirRel, { limit: 500 });
  let out = [];
  for (const o of data || []) {
    const isDir = o.metadata == null || o.id == null;
    const clean = String(o.name || "").replace(/\/+$/, "");
    const full = isDir ? dirRel + clean + "/" : dirRel + clean;
    if (isDir) out = out.concat(await collectDir(bucket, full));
    else out.push(full);
  }
  return out;
}
async function removeDir(dirRel) {
  if (!dirRel) return;
  if (!confirm("\u786E\u5B9A\u5220\u9664\u6574\u4E2A\u6587\u4EF6\u5939\u300C" + displayName(dirRel) + "\u300D\u53CA\u5176\u5168\u90E8\u5185\u5BB9\u5417\uFF1F")) return;
  const bucket = SUPABASE2.buckets[selectedBucket().key];
  const all = await collectDir(bucket, dirRel);
  if (all.length) {
    const { error } = await db.storage.from(bucket).remove(all);
    if (error) {
      toast("\u5220\u9664\u5931\u8D25\uFF1A" + error.message, "err");
      return;
    }
  }
  const map = await loadMap(bucket);
  Object.keys(map).forEach((k) => {
    if (k === dirRel || k.startsWith(dirRel)) delete map[k];
  });
  await saveMap(bucket, map);
  toast("\u6587\u4EF6\u5939\u5DF2\u5220\u9664", "ok");
  refresh();
}
function showErr(msg) {
  const el = $("#sf-err");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
}
function clearErr() {
  const el = $("#sf-err");
  if (el) {
    el.textContent = "";
    el.classList.add("hidden");
  }
}
async function createFolder() {
  const cn = ($("#sf-cn").value || "").trim();
  let en = ($("#sf-en").value || "").trim().toLowerCase();
  clearErr();
  if (!cn) return showErr("\u8BF7\u586B\u5199\u4E2D\u6587\u663E\u793A\u540D");
  if (en && !/^[a-z0-9_-][a-z0-9_-]*$/.test(en)) {
    return showErr("\u82F1\u6587\u6807\u8BC6\u4EC5\u9650\u82F1\u6587\u5C0F\u5199\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u6216\u6A2A\u7EBF");
  }
  if (!en) en = "folder_" + Math.random().toString(36).slice(2, 8);
  const bucket = SUPABASE2.buckets[selectedBucket().key];
  const dirRel = prefix() + en + "/";
  const keep = new Blob([""], { type: "text/plain" });
  const { error: ue } = await db.storage.from(bucket).upload(dirRel + ".keep", keep, { upsert: true });
  if (ue) return showErr("\u521B\u5EFA\u5931\u8D25\uFF1A" + ue.message);
  const map = await loadMap(bucket);
  map[dirRel] = cn;
  await saveMap(bucket, map);
  dirMap[dirRel] = cn;
  close("folder-modal");
  $("#sf-cn").value = "";
  $("#sf-en").value = "";
  toast("\u6587\u4EF6\u5939\u300C" + cn + "\u300D\u5DF2\u521B\u5EFA", "ok");
  refresh(false);
}
async function handleUpload(fileList) {
  const files2 = Array.from(fileList || []);
  if (!files2.length) return;
  const bucket = SUPABASE2.buckets[selectedBucket().key];
  const pfx = prefix();
  let ok = 0;
  for (const file of files2) {
    const path = pfx + file.name;
    const { error } = await db.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) {
      toast(`\u300C${file.name}\u300D\u4E0A\u4F20\u5931\u8D25\uFF1A${error.message}`, "err");
      continue;
    }
    ok += 1;
  }
  if (ok) toast(`\u5DF2\u4E0A\u4F20 ${ok} \u4E2A\u6587\u4EF6`, "ok");
  refresh();
}
function initServerUI() {
  const sel = $("#server-bucket");
  if (sel) {
    sel.innerHTML = SUPABASE.serverBuckets.map((b) => `<option value="${b.key}">${escapeHtml(b.name)}</option>`).join("");
    sel.addEventListener("change", refresh);
  }
  const refreshBtn = $("#btn-server-refresh");
  if (refreshBtn) refreshBtn.addEventListener("click", refresh);
  const upBtn = $("#btn-server-up");
  if (upBtn) upBtn.addEventListener("click", () => {
    const parent = parentPrefix();
    const input = $("#server-prefix");
    if (input) input.value = parent;
    refresh();
  });
  const folderBtn = $("#btn-server-folder");
  if (folderBtn) folderBtn.addEventListener("click", () => {
    clearErr();
    open("folder-modal");
  });
  const cancelSf = $("#cancel-sf");
  if (cancelSf) cancelSf.addEventListener("click", () => close("folder-modal"));
  const confirmSf = $("#confirm-sf");
  if (confirmSf) confirmSf.addEventListener("click", createFolder);
  const uploadBtn = $("#btn-server-upload");
  const fileInput = $("#server-file");
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      handleUpload(fileInput.files);
      fileInput.value = "";
    });
  }
  const prefixInput = $("#server-prefix");
  if (prefixInput) prefixInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") refresh();
  });
}
function renderServerView() {
  refresh();
}

// assets/js/ui/iconCarousel.js
var BUCKET3 = SUPABASE.buckets.icons;
var FOLDER2 = SUPABASE.iconFolder;
var files = [];
var currentIndex = -1;
var timer = null;
var locked = false;
function publicUrl2(name) {
  const { data } = db.storage.from(BUCKET3).getPublicUrl(`${FOLDER2}/${name}`);
  return data?.publicUrl || "";
}
async function loadList() {
  try {
    const { data, error } = await db.storage.from(BUCKET3).list(FOLDER2, { limit: 500 });
    if (error) throw error;
    files = (data || []).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f.name || "")).map((f) => f.name).sort();
    if (files.length && !timer) timer = setInterval(rotate, TIMING.iconRotate);
    return files.length;
  } catch (err) {
    console.warn("[iconCarousel] \u56FE\u6807\u5217\u8868\u8BFB\u53D6\u5931\u8D25:", err.message);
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
  const img = $("#nav-icon-img");
  if (!img) return;
  const url = `${publicUrl2(files[index])}?t=${Date.now()}`;
  const probe = new Image();
  probe.onload = () => {
    currentIndex = index;
    img.style.opacity = "0";
    setTimeout(() => {
      img.src = url;
      img.style.opacity = "1";
    }, 200);
  };
  probe.onerror = () => console.warn("[iconCarousel] \u56FE\u6807\u52A0\u8F7D\u5931\u8D25:", files[index]);
  probe.src = url;
}
function rotate() {
  if (files.length) switchTo(pickRandom(currentIndex));
}
function initIconCarousel() {
  const wrap = $("#nav-icon-wrap");
  wrap?.addEventListener("click", () => {
    if (locked) return;
    locked = true;
    switchTo(pickRandom(currentIndex));
    setTimeout(() => locked = false, 400);
  });
  loadList().then((count2) => {
    if (count2) switchTo(pickRandom(currentIndex));
  });
  setInterval(async () => {
    const count2 = await loadList();
    if (count2) switchTo(pickRandom(currentIndex));
  }, TIMING.iconRefresh);
}

// assets/js/pet/petEngine.js
var PET_MODE = {
  IDLE: "idle",
  TALK: "talk",
  DRAG: "drag",
  SLEEP: "sleep",
  ALERT: "alert"
};
var PET_MOOD = { CALM: "calm", HAPPY: "happy", WORRIED: "worried" };
function createPetEngine(options = {}) {
  const cfg = {
    talkHoldMs: 6e3,
    sleepAfterMs: 9e4,
    alertHoldMs: 1400,
    ...options
  };
  const listeners3 = /* @__PURE__ */ new Set();
  const state2 = {
    mode: PET_MODE.IDLE,
    mood: PET_MOOD.CALM,
    speech: null,
    pokes: 0,
    modeSince: Date.now(),
    lastInput: Date.now()
  };
  let speechTimer = null;
  let modeTimer = null;
  function emit2(type, payload) {
    listeners3.forEach((fn) => {
      try {
        fn({ type, state: state2, payload });
      } catch (err) {
        console.error("[petEngine] \u76D1\u542C\u5668\u5F02\u5E38:", err);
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
    if (state2.mode !== mode) {
      state2.mode = mode;
      state2.modeSince = Date.now();
      emit2("mode", mode);
    }
    if (modeTimer) clearTimeout(modeTimer);
    modeTimer = null;
    if (holdMs) {
      modeTimer = setTimeout(() => {
        if (state2.mode === mode) setMode(PET_MODE.IDLE);
      }, holdMs);
    }
  }
  function say(text, holdMs = cfg.talkHoldMs) {
    if (!text) return;
    state2.speech = text;
    state2.lastInput = Date.now();
    emit2("speech", text);
    if (state2.mode !== PET_MODE.DRAG && state2.mode !== PET_MODE.DANCE) setMode(PET_MODE.TALK, holdMs + 400);
    if (speechTimer) clearTimeout(speechTimer);
    speechTimer = setTimeout(() => {
      state2.speech = null;
      emit2("speech", null);
    }, holdMs);
  }
  function poke() {
    state2.pokes += 1;
    state2.lastInput = Date.now();
    state2.mood = PET_MOOD.HAPPY;
    emit2("poke", state2.pokes);
    setMode(PET_MODE.TALK, 900);
    setTimeout(() => {
      if (state2.mood === PET_MOOD.HAPPY) state2.mood = PET_MOOD.CALM;
    }, 1600);
  }
  function alert(text) {
    state2.mood = PET_MOOD.WORRIED;
    setMode(PET_MODE.ALERT, cfg.alertHoldMs);
    if (text) say(text, cfg.talkHoldMs);
    setTimeout(() => {
      if (state2.mood === PET_MOOD.WORRIED) state2.mood = PET_MOOD.CALM;
    }, cfg.alertHoldMs + 600);
  }
  function wake() {
    state2.lastInput = Date.now();
    if (state2.mode === PET_MODE.SLEEP) setMode(PET_MODE.IDLE);
  }
  function dragStart() {
    state2.lastInput = Date.now();
    setMode(PET_MODE.DRAG);
  }
  function dragEnd() {
    state2.lastInput = Date.now();
    setMode(PET_MODE.IDLE);
  }
  function tick(now = Date.now()) {
    if (state2.mode === PET_MODE.DRAG) return;
    const idle = now - state2.lastInput;
    if (idle > cfg.sleepAfterMs && state2.mode !== PET_MODE.SLEEP) {
      if (state2.speech) return;
      setMode(PET_MODE.SLEEP);
    }
  }
  function on2(fn) {
    listeners3.add(fn);
    return () => listeners3.delete(fn);
  }
  function destroy() {
    clearTimers();
    listeners3.clear();
  }
  return { state: state2, on: on2, say, poke, alert, wake, dragStart, dragEnd, tick, destroy, config: cfg };
}

// assets/js/pet/petAssistant.js
function onlineCutoff() {
  return new Date(Date.now() - LIMITS.presenceTtlMs).toISOString();
}
function groupOnline(rows2, selfVid = currentVisitorId()) {
  const map = /* @__PURE__ */ new Map();
  for (const row of rows2 || []) {
    const name = row.username || "\u6E38\u5BA2";
    const seen = map.get(name);
    const at = Date.parse(row.last_active) || 0;
    if (!seen) {
      map.set(name, { username: name, sessions: 1, lastActive: at, self: row.vid === selfVid });
      continue;
    }
    seen.sessions += 1;
    if (at > seen.lastActive) seen.lastActive = at;
    if (row.vid === selfVid) seen.self = true;
  }
  return Array.from(map.values()).sort((a, b) => b.lastActive - a.lastActive);
}
async function collect() {
  let rows2 = [];
  let degraded = false;
  try {
    if (state.session) rows2 = await list3(onlineCutoff());
  } catch (err) {
    degraded = true;
    console.warn("[petAssistant] \u5728\u7EBF\u540D\u5355\u83B7\u53D6\u5931\u8D25:", err.message);
  }
  const online = groupOnline(rows2);
  const files2 = state.files || [];
  const totalSize = files2.reduce((sum, f) => sum + (Number(f.size) || 0), 0);
  const latest = files2.reduce((acc, f) => {
    const at = Date.parse(f.created_at) || 0;
    return at > (acc.at || 0) ? { name: f.name, at } : acc;
  }, {});
  return {
    degraded,
    status: state.metrics.status || "\u6B63\u5728\u8FDE\u63A5\u2026",
    ready: !!state.metrics.ready,
    latency: state.metrics.latency || 0,
    requests: state.metrics.requests || 0,
    uptimeMs: Date.now() - (state.metrics.startedAt || Date.now()),
    lastSyncAt: state.metrics.lastSyncAt || 0,
    online,
    onlineCount: online.length,
    guestCount: online.filter((u) => u.username === "\u6E38\u5BA2").length,
    fileCount: files2.length,
    totalSize,
    latestFile: latest.name || "",
    latestFileAt: latest.at || 0,
    logs: state.logs || [],
    quota: LIMITS.storageQuota
  };
}
var pick = (list4) => list4[Math.floor(Math.random() * list4.length)];
function timeGreeting() {
  const h = (/* @__PURE__ */ new Date()).getHours();
  if (h >= 5 && h < 9) return "\u65E9\u4E0A\u597D\u5440\uFF0C\u4ECA\u5929\u4E5F\u8981\u597D\u597D\u5B58\u6587\u4EF6\uFF5E";
  if (h >= 9 && h < 12) return "\u4E0A\u5348\u597D\uFF0C\u6211\u628A\u9CB8\u9C7C\u8033\u6735\u7AD6\u8D77\u6765\u4E86";
  if (h >= 12 && h < 14) return "\u4E2D\u5348\u5566\uFF0C\u5403\u996D\u524D\u8BB0\u5F97\u4FDD\u5B58\u8FDB\u5EA6";
  if (h >= 14 && h < 18) return "\u4E0B\u5348\u6709\u70B9\u56F0\uFF0C\u6211\u53EF\u4EE5\u966A\u4F60\u8BF4\u8BF4\u8BDD";
  if (h >= 18 && h < 22) return "\u5929\u9ED1\u4E86\uFF0C\u5C0F\u9C7C\u628A\u706F\u7559\u7740";
  return "\u8FD9\u4E48\u665A\u8FD8\u4E0D\u7761\uFF1F\u6211\u966A\u4F60\u628A\u8FD9\u4E9B\u5B58\u5B8C";
}
function smallTalk(snap) {
  if (!snap) return timeGreeting();
  if (!snap.ready) {
    return pick([
      "\u8FDE\u4E0D\u4E0A\u6570\u636E\u5E93\u2026\u6211\u5148\u8E72\u7740",
      "\u7F51\u7EDC\u597D\u50CF\u5361\u4F4F\u4E86\uFF0C\u8981\u4E0D\u8981\u5237\u65B0\u770B\u770B",
      "\u8FDE\u63A5\u65AD\u4E86\uFF0C\u6211\u5728\u7B49\u5B83\u56DE\u6765",
      "\u4FE1\u53F7\u4E0D\u597D\uFF0C\u6211\u5148\u628A\u5C3E\u5DF4\u6536\u8D77\u6765"
    ]);
  }
  const pool = [
    timeGreeting(),
    "\u6211\u628A\u9CB8\u9C7C\u8033\u6735\u7AD6\u8D77\u6765\u4E86\uFF0C\u6709\u4E8B\u53EB\u6211",
    "\u5C0F\u79D1\u7BA1\u6280\u672F\uFF0C\u6211\u7BA1\u53EF\u7231\uFF0C\u5206\u5DE5\u660E\u786E",
    "\u957F\u6309\u6211\u5C31\u80FD\u6253\u5F00\u52A9\u624B\u9762\u677F\u54E6",
    "\u60F3\u627E\u6587\u4EF6\u7684\u8BDD\uFF0C\u4E0A\u9762\u6709\u641C\u7D22\u6846",
    "\u521A\u628A\u65E5\u5FD7\u6E05\u5E72\u51C0\uFF0C\u611F\u89C9\u6E05\u723D\u591A\u4E86",
    "\u6211\u5C3E\u5DF4\u4E0A\u7684\u6C34\u73E0\u662F\u521A\u6D17\u7684\uFF0C\u4E0D\u662F\u6F0F\u6C34",
    "\u4F18\u76D8\u3001\u786C\u76D8\u3001\u7F51\u76D8\u2026\u2026\u90FD\u4E0D\u5982\u6211\u8FD9\u4E2A\u6876",
    "\u6709\u5BA2\u4EBA\u6765\u7684\u65F6\u5019\u6211\u4F1A\u6253\u62DB\u547C\u7684",
    "\u522B\u628A\u5BC6\u7801\u5199\u8FDB\u6587\u4EF6\u540D\u91CC\u5440",
    `\u5EF6\u8FDF ${snap.latency}ms\uFF0C${snap.status}`,
    `\u5DF2\u7ECF\u53D1\u4E86 ${snap.requests} \u6B21\u8BF7\u6C42\uFF0C\u4E00\u6B21\u6CA1\u843D`
  ];
  if (snap.fileCount === 0) pool.push("\u6587\u4EF6\u5E7F\u573A\u8FD8\u662F\u7A7A\u7684\uFF0C\u4F60\u53EF\u4EE5\u5F53\u7B2C\u4E00\u4E2A\u4E0A\u4F20\u7684\u4EBA");
  if (snap.onlineCount >= 3) pool.push(`\u73B0\u5728 ${snap.onlineCount} \u4EBA\u5728\u4E00\u8D77\u901B\uFF0C\u70ED\u95F9`);
  if (snap.onlineCount === 1) pool.push("\u73B0\u5728\u53EA\u6709\u4F60\u548C\u6211\uFF0C\u5B89\u9759\u5F97\u80FD\u542C\u89C1\u6D77\u6D6A");
  if (snap.latency > 800) pool.push(`\u7F51\u7EDC\u6709\u70B9\u6162\uFF08${snap.latency}ms\uFF09\uFF0C\u6211\u7B49\u7B49\u5B83`);
  if (snap.totalSize > 0) pool.push(`\u5DF2\u7ECF\u5B58\u4E86 ${snap.fileCount} \u4E2A\u6587\u4EF6\uFF0C\u5171 ${formatSize(snap.totalSize)}`);
  if (snap.latestFile) pool.push(`\u6700\u65B0\u90A3\u4E2A\u662F\u300C${snap.latestFile}\u300D\uFF0C\u6211\u770B\u89C1\u4E86`);
  if (snap.uptimeMs > 36e5) pool.push(`\u4F60\u5DF2\u7ECF\u5728\u8FD9\u513F\u5F85\u4E86 ${formatDuration(snap.uptimeMs)}`);
  return pick(pool);
}
function pokeTalk(snap) {
  const pool = [
    "\u8BF6\uFF1F\u6211\u5728\u5462",
    "\u8BF6\u563F\uFF5E",
    "\u522B\u6233\u5566\uFF0C\u5C3E\u5DF4\u4F1A\u75D2\u7684",
    "\u6211\u5728\u6211\u5728\uFF0C\u4E00\u76F4\u90FD\u5728",
    "\u6233\u6211\u4E09\u6B21\u4F1A\u6389\u5C0F\u9C7C\u5E72\uFF08\u9A97\u4F60\u7684\uFF09",
    "\u4ECA\u5929\u4E5F\u662F\u88AB\u6233\u7684\u4E00\u5929",
    "\u6709\u4E8B\u60C5\u5C31\u76F4\u63A5\u8BF4\u561B",
    "\u6211\u521A\u772F\u4E86\u4E00\u4E0B\uFF0C\u88AB\u4F60\u53EB\u9192\u4E86",
    "\u70B9\u6211\u53F3\u4E0B\u89D2\uFF0C\u80FD\u770B\u5230\u5B9E\u65F6\u65E5\u5FD7"
  ];
  if (snap) {
    pool.push(
      `\u8981\u6211\u770B\u770B\u72B6\u6001\u5417\uFF1F\u5EF6\u8FDF ${snap.latency}ms`,
      `\u73B0\u5728 ${snap.onlineCount} \u4EBA\u5728\u7EBF\u54E6`,
      snap.fileCount ? `\u5DF2\u7ECF\u5B58\u4E86 ${snap.fileCount} \u4E2A\u6587\u4EF6\u5566` : "\u6587\u4EF6\u5E7F\u573A\u8FD8\u662F\u7A7A\u7684\u5462"
    );
  }
  return pick(pool);
}
function greetTalk(name, isNew = false) {
  const who = name || "\u670B\u53CB";
  if (isNew) {
    return pick([`\u6B22\u8FCE\u65B0\u670B\u53CB ${who}\uFF01`, `${who} \u7B2C\u4E00\u6B21\u6765\u5427\uFF1F\u968F\u4FBF\u901B\uFF5E`, `${who} \u4F60\u597D\u5440\uFF0C\u6211\u662F\u5C0F\u9C7C`]);
  }
  return pick([`\u6B22\u8FCE\u56DE\u6765\uFF0C${who}\uFF01`, `${who} \u56DE\u6765\u5566\uFF0C\u706F\u4E00\u76F4\u7ED9\u4F60\u7559\u7740`, `\u53C8\u89C1\u9762\u4E86\uFF0C${who}`]);
}
function welcomeLine(name, isNew = false) {
  const who = name || "\u670B\u53CB";
  if (isNew) return `${who} \u7B2C\u4E00\u6B21\u6765\u5230\u6587\u4EF6\u5E7F\u573A\uFF0C\u6B22\u8FCE\uFF5E`;
  return pick([`\u6B22\u8FCE ${who} \u56DE\u6765\uFF0C\u4ECA\u5929\u4E5F\u4E00\u8D77\u597D\u597D\u5B58\u6587\u4EF6\u5427`, `${who} \u4E0A\u7EBF\u5566\uFF0C\u5C0F\u9C7C\u628A\u95E8\u5F00\u7740`]);
}
function logTalk(entry) {
  if (!entry) return "";
  const msg = String(entry.msg || "").slice(0, 28);
  if (/^\[小鱼\]/.test(msg)) return "";
  if (entry.type === "error") return pick([`\u51FA\u9519\u4E86\uFF1A${msg}`, `\u6CE8\u610F\uFF0C\u521A\u624D\u6709\u5F02\u5E38\uFF1A${msg}`]);
  if (entry.type === "warn") return pick([`\u63D0\u9192\u4E00\u4E0B\uFF1A${msg}`]);
  if (/上传/.test(msg)) return pick([`\u6709\u4EBA\u4E0A\u4F20\u4E86\u4E1C\u897F\uFF1A${msg}`, `\u65B0\u6587\u4EF6\u5230\u8D27\uFF1A${msg}`]);
  if (/删除/.test(msg)) return pick([`\u6709\u6587\u4EF6\u88AB\u5220\u4E86\uFF1A${msg}`]);
  if (/公开/.test(msg)) return pick([`\u516C\u5F00\u6E05\u5355\u53D8\u4E86\uFF1A${msg}`]);
  if (/登录/.test(msg)) return pick([`\u6709\u4EBA\u767B\u5F55\u4E86\uFF1A${msg}`]);
  return "";
}
function statusRows(snap) {
  return [
    { label: "\u8FDE\u63A5\u72B6\u6001", value: snap.status, tone: snap.ready ? "ok" : "err" },
    { label: "\u63A5\u53E3\u5EF6\u8FDF", value: `${snap.latency} ms`, tone: snap.latency > 800 ? "warn" : "ok" },
    { label: "\u5728\u7EBF\u4EBA\u6570", value: `${snap.onlineCount} \u4EBA${snap.guestCount ? `\uFF08\u6E38\u5BA2 ${snap.guestCount}\uFF09` : ""}` },
    { label: "\u6587\u4EF6\u6570\u91CF", value: `${snap.fileCount} \u4E2A` },
    { label: "\u5B58\u50A8\u5360\u7528", value: `${formatSize(snap.totalSize)} / ${formatSize(snap.quota)}` },
    { label: "\u6700\u8FD1\u540C\u6B65", value: snap.lastSyncAt ? formatTimestamp(new Date(snap.lastSyncAt).toISOString()) : "\u2014" },
    { label: "\u672C\u6B21\u8FD0\u884C", value: formatDuration(snap.uptimeMs) },
    { label: "\u8BF7\u6C42\u6B21\u6570", value: String(snap.requests) },
    { label: "\u65E5\u5FD7\u6761\u6570", value: `${snap.logs.length} \u6761` },
    { label: "\u6570\u636E\u6E90", value: SUPABASE.url.replace("https://", "") }
  ];
}

// assets/js/pet/petUI.js
var PANEL_TABS = [
  { id: "status", label: "\u8FD0\u884C\u72B6\u6001", icon: "fa-heartbeat" },
  { id: "online", label: "\u5728\u7EBF\u7528\u6237", icon: "fa-users" },
  { id: "logs", label: "\u5B9E\u65F6\u65E5\u5FD7", icon: "fa-list-alt" }
];
var TYPE_TONE = { error: "err", warn: "warn", ok: "ok", info: "info" };
var engine = null;
var root = null;
var panelEl = null;
var bubbleEl = null;
var petEl = null;
var pawEl = null;
var panelOpen = false;
var activeTab = "status";
var snapshot = null;
var refreshTimer = null;
var talkTimer = null;
var tickTimer = null;
var dragState = null;
var longPressTimer = null;
var longPressed = false;
var lastLogKey = "";
var autoScroll = true;
function loadPos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pet);
    if (!raw) return null;
    const pos = JSON.parse(raw);
    if (typeof pos.x === "number" && typeof pos.y === "number") return pos;
  } catch {
  }
  return null;
}
function savePos(pos) {
  try {
    localStorage.setItem(STORAGE_KEYS.pet, JSON.stringify(pos));
  } catch {
  }
}
function clampPos(x, y) {
  const size = petEl ? petEl.offsetWidth : 120;
  const maxX = window.innerWidth - size - 8;
  const maxY = window.innerHeight - (petEl ? petEl.offsetHeight : 160) - 8;
  return { x: Math.min(Math.max(8, x), Math.max(8, maxX)), y: Math.min(Math.max(8, y), Math.max(8, maxY)) };
}
function applyPos(pos) {
  root.style.left = pos.x + "px";
  root.style.top = pos.y + "px";
  root.style.right = "auto";
  root.style.bottom = "auto";
}
function showBubble(text) {
  if (!bubbleEl) return;
  if (!text) {
    bubbleEl.classList.remove("is-on");
    return;
  }
  bubbleEl.innerHTML = `<span class="pet-bubble-text">${escapeHtml(text)}</span><span class="pet-bubble-acts">
       <button class="pet-bubble-link" data-pet="panel" type="button">\u770B\u72B6\u6001</button>
     </span>`;
  bubbleEl.classList.add("is-on");
}
function panelShell() {
  return `
    <div class="pet-panel-mask" data-pet="close"></div>
    <section class="pet-panel" role="dialog" aria-label="\u684C\u5BA0\u52A9\u624B">
      <header class="pet-panel-head">
        <div class="pet-panel-title"><i class="fa fa-paw"></i> \u5C0F\u9C7C\u7684\u52A9\u624B</div>
        <div class="pet-panel-actions">
          <button class="pet-icon-btn" data-pet="refresh" title="\u5237\u65B0"><i class="fa fa-refresh"></i></button>
          <button class="pet-icon-btn" data-pet="close" title="\u5173\u95ED"><i class="fa fa-times"></i></button>
        </div>
      </header>
      <nav class="pet-tabs">
        ${PANEL_TABS.map(
    (t) => `<button class="pet-tab${t.id === activeTab ? " is-active" : ""}" data-pet="tab" data-tab="${t.id}" type="button">
               <i class="fa ${t.icon}"></i><span>${t.label}</span>
             </button>`
  ).join("")}
      </nav>
      <div class="pet-panel-body" id="pet-panel-body">
        <div class="pet-loading"><i class="fa fa-spinner fa-spin"></i> \u6B63\u5728\u8BFB\u53D6\u2026</div>
      </div>
      <footer class="pet-panel-foot">
        <span>\u6570\u636E\u6765\u6E90\uFF1ASupabase \xB7 \u5B9E\u65F6\u8BA2\u9605</span>
        <span class="pet-foot-actions">
          <button class="pet-text-btn" data-pet="hide" type="button">\u8BA9\u5B83\u4F11\u606F</button>
        </span>
      </footer>
    </section>`;
}
function renderPanel() {
  const body = $("#pet-panel-body");
  if (!body || !snapshot) return;
  if (activeTab === "status") {
    body.innerHTML = `
      <div class="pet-status-hero ${snapshot.ready ? "is-ok" : "is-err"}">
        <div class="pet-hero-dot"></div>
        <div>
          <div class="pet-hero-title">${escapeHtml(snapshot.status)}</div>
          <div class="pet-hero-sub">\u5EF6\u8FDF ${snapshot.latency}ms \xB7 \u5DF2\u8FD0\u884C ${formatDurationShort(snapshot.uptimeMs)}</div>
        </div>
      </div>
      <ul class="pet-kv">
        ${statusRows(snapshot).map(
      (row) => `<li><span>${escapeHtml(row.label)}</span>
              <b class="${row.tone ? "tone-" + row.tone : ""}">${escapeHtml(row.value)}</b></li>`
    ).join("")}
      </ul>`;
    return;
  }
  if (activeTab === "online") {
    const list4 = snapshot.online;
    body.innerHTML = list4.length ? `<ul class="pet-online">${list4.map(
      (u) => `<li>
              <span class="pet-dot"></span>
              <span class="pet-online-name">${escapeHtml(u.username)}${u.self ? "<em>\u6211</em>" : ""}</span>
              <span class="pet-online-meta">${u.sessions > 1 ? u.sessions + " \u4E2A\u6807\u7B7E\u9875 \xB7 " : ""}${agoText(u.lastActive)}</span>
            </li>`
    ).join("")}</ul>` : `<div class="pet-empty"><i class="fa fa-user-o"></i> \u6682\u65E0\u5176\u4ED6\u5728\u7EBF\u7528\u6237</div>`;
    return;
  }
  const logs = snapshot.logs.slice(-40).reverse();
  body.innerHTML = `
    <div class="pet-log-bar">
      <span>\u6700\u8FD1 ${logs.length} \u6761</span>
      <label class="pet-switch"><input type="checkbox" data-pet="autoscroll" ${autoScroll ? "checked" : ""}> \u81EA\u52A8\u6EDA\u5230\u6700\u65B0</label>
    </div>
    ${logs.length ? `<ul class="pet-logs">${logs.map(
    (l) => `<li class="tone-${TYPE_TONE[l.type] || "info"}">
                <span class="pet-log-time">${escapeHtml(l.t || formatClock())}</span>
                <span class="pet-log-msg">${escapeHtml(l.msg)}</span>
              </li>`
  ).join("")}</ul>` : `<div class="pet-empty"><i class="fa fa-list-alt"></i> \u8FD8\u6CA1\u6709\u65E5\u5FD7</div>`}`;
}
function formatDurationShort(ms) {
  const total = Math.max(0, Math.floor(ms / 1e3));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  if (h) return `${h} \u5C0F\u65F6 ${m} \u5206`;
  if (m) return `${m} \u5206 ${total % 60} \u79D2`;
  return `${total} \u79D2`;
}
function agoText(ts) {
  const diff = Math.max(0, Date.now() - (ts || 0));
  const s = Math.floor(diff / 1e3);
  if (s < 60) return `${s} \u79D2\u524D\u6D3B\u8DC3`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} \u5206\u949F\u524D\u6D3B\u8DC3`;
  return formatTimestamp(new Date(ts).toISOString());
}
async function refresh2(showSpinner = false) {
  if (showSpinner) {
    const body = $("#pet-panel-body");
    if (body) body.innerHTML = `<div class="pet-loading"><i class="fa fa-spinner fa-spin"></i> \u6B63\u5728\u8BFB\u53D6\u2026</div>`;
  }
  try {
    snapshot = await collect();
  } catch (err) {
    console.warn("[petUI] \u5FEB\u7167\u8BFB\u53D6\u5931\u8D25:", err.message);
    return;
  }
  if (panelOpen) renderPanel();
  updateBadge();
}
function updateBadge() {
  const badge = $(".pet-badge", root);
  if (!badge || !snapshot) return;
  badge.textContent = snapshot.onlineCount > 0 ? String(snapshot.onlineCount) : "";
  badge.classList.toggle("is-off", snapshot.onlineCount === 0);
}
function openPanel() {
  if (!panelEl) return;
  panelOpen = true;
  panelEl.classList.add("is-open");
  renderPanel();
  refresh2(true);
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => refresh2(false), PET.panelRefreshMs);
}
function closePanel() {
  if (!panelEl) return;
  panelOpen = false;
  panelEl.classList.remove("is-open");
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = null;
}
var animEl = null;
var currentAnim = "";
var pokeTimer = null;
function showAnim(url) {
  if (!animEl || !url) return;
  if (currentAnim === url) return;
  currentAnim = url;
  animEl.src = url;
}
function playClick() {
  if (!root) return;
  root.classList.remove("is-poked");
  void root.offsetWidth;
  root.classList.add("is-poked");
  if (pokeTimer) clearTimeout(pokeTimer);
  pokeTimer = setTimeout(() => root.classList.remove("is-poked"), PET.anim.clickHoldMs);
}
function bindAnimFallback() {
  if (!animEl) return;
  animEl.addEventListener("error", () => {
    if (animEl.dataset.fb) return;
    animEl.dataset.fb = "1";
    animEl.src = PET.anim.fallback;
  });
}
function clearLongPress() {
  if (longPressTimer) clearTimeout(longPressTimer);
  longPressTimer = null;
  longPressed = false;
}
function bindDrag() {
  petEl.addEventListener("pointerdown", (event) => {
    if (event.button !== void 0 && event.button !== 0) return;
    const rect = root.getBoundingClientRect();
    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      moved: false
    };
    longPressed = false;
    petEl.setPointerCapture?.(event.pointerId);
    root.classList.add("is-dragging");
    longPressTimer = setTimeout(() => {
      longPressed = true;
      openPanel();
    }, 500);
  });
  window.addEventListener("pointermove", (event) => {
    if (!dragState) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > 5) {
      dragState.moved = true;
      clearLongPress();
      engine.dragStart();
      showBubble(null);
    }
    if (!dragState.moved) return;
    const pos = clampPos(dragState.originLeft + dx, dragState.originTop + dy);
    applyPos(pos);
    dragState.pos = pos;
    const tilt = Math.max(-10, Math.min(10, dx / 12));
    root.style.setProperty("--pet-tilt", tilt + "deg");
  });
  window.addEventListener("pointerup", () => {
    if (!dragState) return;
    const moved = dragState.moved;
    const pos = dragState.pos;
    const wasLong = longPressed;
    dragState = null;
    clearLongPress();
    root.classList.remove("is-dragging");
    root.style.setProperty("--pet-tilt", "0deg");
    if (!moved && !wasLong) {
      engine.poke();
      if (snapshot) engine.say(pokeTalk(snapshot), 4500);
      return;
    }
    engine.dragEnd();
    if (pos) savePos(pos);
  });
}
function mountPet() {
  root = $("#pet-root");
  if (!root || !PET.enabled) return;
  root.innerHTML = `
    <div class="pet-bubble" id="pet-bubble"></div>
    <button class="pet-body" id="pet-body" type="button" aria-label="\u684C\u5BA0\u52A9\u624B">
      <span class="pet-badge"></span>
      <img class="pet-img" alt="" draggable="false">
    </button>
    <button class="pet-paw" id="pet-paw" type="button" title="\u53EC\u56DE\u684C\u5BA0"><i class="fa fa-paw"></i></button>
    <div class="pet-panel-wrap" id="pet-panel-wrap">${panelShell()}</div>`;
  petEl = $("#pet-body");
  bubbleEl = $("#pet-bubble");
  pawEl = $("#pet-paw");
  panelEl = $("#pet-panel-wrap");
  animEl = $(".pet-img", root);
  engine = createPetEngine({ sleepAfterMs: PET.sleepAfterMs });
  const stored = loadPos();
  const place = () => {
    const base = stored || {
      x: window.innerWidth - (petEl.offsetWidth || 120) - 24,
      y: window.innerHeight - (petEl.offsetHeight || 160) - 24
    };
    applyPos(clampPos(base.x, base.y));
  };
  place();
  setTimeout(place, 0);
  window.addEventListener("resize", () => {
    const rect = root.getBoundingClientRect();
    applyPos(clampPos(rect.left, rect.top));
  });
  engine.on(({ type, state: state2 }) => {
    root.dataset.mode = state2.mode;
    root.dataset.mood = state2.mood;
    if (type === "speech") showBubble(state2.speech);
    else if (type === "poke") playClick();
  });
  bindAnimFallback();
  showAnim(PET.anim.idle);
  bindDrag();
  petEl.addEventListener("dblclick", openPanel);
  root.addEventListener("click", (event) => {
    const el = event.target.closest("[data-pet]");
    if (!el) return;
    const action = el.dataset.pet;
    if (action === "panel") openPanel();
    else if (action === "close") closePanel();
    else if (action === "refresh") refresh2(true);
    else if (action === "hide") hidePet();
    else if (action === "tab" && el.dataset.tab) {
      activeTab = el.dataset.tab;
      root.querySelectorAll(".pet-tab").forEach((btn) => btn.classList.toggle("is-active", btn === el));
      renderPanel();
    }
  });
  root.addEventListener("change", (event) => {
    if (event.target.matches('[data-pet="autoscroll"]')) autoScroll = event.target.checked;
  });
  pawEl.addEventListener("click", showPet);
  on("logs:changed", (logs) => {
    const last = logs[logs.length - 1];
    if (!last) return;
    const key = `${last.t || ""}|${last.msg}`;
    if (key === lastLogKey) return;
    lastLogKey = key;
    if (panelOpen && activeTab === "logs") renderPanel();
    const line = logTalk(last);
    if (line && last.type !== "info") engine.alert(line);
    else if (line) engine.say(line, 4e3);
  });
  const GREET_KEY = "filehub.pet.greeted.v1";
  function greetedBefore(name) {
    try {
      const arr = JSON.parse(sessionStorage.getItem(GREET_KEY) || "[]");
      return Array.isArray(arr) && arr.includes(name);
    } catch {
      return false;
    }
  }
  function markGreeted(name) {
    try {
      const arr = JSON.parse(sessionStorage.getItem(GREET_KEY) || "[]");
      const next = (Array.isArray(arr) ? arr : []).concat(name).slice(-20);
      sessionStorage.setItem(GREET_KEY, JSON.stringify(next));
    } catch {
    }
  }
  on("auth:login", (session) => {
    const name = session?.username || "\u670B\u53CB";
    const born = Date.parse(session?.createdAt || "");
    const isNew = Number.isFinite(born) ? Date.now() - born < 10 * 60 * 1e3 : !greetedBefore(name);
    markGreeted(name);
    engine.say(greetTalk(name, isNew), 6500);
    addAs("\u5C0F\u9C7C", welcomeLine(name, isNew), "ok");
  });
  on("auth:logout", () => {
    addAs("\u5C0F\u9C7C", "\u6709\u4EBA\u9000\u51FA\u4E86\uFF0C\u5C0F\u9C7C\u7EE7\u7EED\u770B\u5BB6", "info");
  });
  on("metrics:changed", (metrics) => {
    root.dataset.online = metrics.ready ? "1" : "0";
    if (!metrics.ready && snapshot?.ready) engine.alert("\u6570\u636E\u5E93\u8FDE\u4E0D\u4E0A\u4E86\uFF0C\u6211\u53BB\u770B\u770B");
  });
  on("files:changed", () => {
    if (panelOpen) refresh2(false);
  });
  tickTimer = setInterval(() => engine.tick(), 15e3);
  talkTimer = setInterval(async () => {
    if (panelOpen || document.hidden || engine.state.speech) return;
    if (!snapshot) await refresh2(false);
    engine.say(smallTalk(snapshot), PET.talkHoldMs);
  }, PET.talkEveryMs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) showBubble(null);
  });
  if (isPetHidden()) root.classList.add("is-hidden");
  refresh2(false);
  setTimeout(() => {
    if (!engine.state.speech) engine.say("\u70B9\u6211\u6233\u4E00\u4E0B\uFF0C\u957F\u6309\u6211\u6253\u5F00\u52A9\u624B\u9762\u677F\uFF5E", 6e3);
  }, 1200);
  if (!state.session) {
    setTimeout(() => addAs("\u5C0F\u9C7C", "\u6709\u5BA2\u4EBA\u8DEF\u8FC7\uFF0C\u5C0F\u9C7C\u5728\u95E8\u53E3\u6253\u4E86\u4E2A\u62DB\u547C", "info"), 2600);
  }
}
function hidePet() {
  closePanel();
  localStorage.setItem(STORAGE_KEYS.petHidden, "1");
  root.classList.add("is-hidden");
}
function showPet() {
  localStorage.removeItem(STORAGE_KEYS.petHidden);
  root.classList.remove("is-hidden");
  engine.wake();
  engine.say("\u6211\u56DE\u6765\u5566", 3e3);
}
function isPetHidden() {
  return localStorage.getItem(STORAGE_KEYS.petHidden) === "1";
}

// assets/js/app.js
function navigate(view) {
  const target = VIEWS.includes(view) ? view : "files";
  if (!canAccessView(target, state.session)) {
    toast(target === "server" ? "\u65E0\u6743\u9650\uFF1A\u4EC5\u8D85\u7EA7\u7BA1\u7406\u5458\u53EF\u8BBF\u95EE" : "\u8BF7\u5148\u767B\u5F55\u540E\u518D\u4F7F\u7528\u8BE5\u529F\u80FD", "warn");
    if (target !== "files") return navigate("files");
    return;
  }
  VIEWS.forEach((name) => {
    const el = $(`#view-${name}`);
    if (el) el.classList.toggle("hidden", name !== target);
  });
  setView(target);
  markActiveView(target);
  switch (target) {
    case "files":
      renderFiles();
      updateStats();
      break;
    case "dashboard":
      renderDashboard();
      ping().catch(() => {
      });
      refreshOnline().catch(() => {
      });
      break;
    case "users":
      renderUsers();
      break;
    case "navs":
      renderNavList();
      break;
    case "settings":
      renderSettings();
      break;
    case "chat":
      renderChatView();
      break;
    case "privacy":
      break;
    case "server":
      renderServerView();
      break;
    default:
      break;
  }
}
function bindRouter() {
  $$(".nav-item[data-view]").forEach((el) => {
    el.addEventListener("click", () => navigate(el.dataset.view));
  });
  const topAvatar = $("#topbar-avatar");
  if (topAvatar) topAvatar.addEventListener("click", () => navigate("settings"));
}
async function loadAll() {
  await Promise.all([
    refreshUsers(),
    refreshFiles(),
    refreshSettings()
  ]);
  reconcileSession(state.users);
  markSynced();
}
var syncing = false;
async function sync() {
  if (syncing) return;
  syncing = true;
  try {
    await loadAll();
    if (state.ui.view === "dashboard") await refreshOnline();
  } catch (err) {
    console.warn("[app] \u540C\u6B65\u5931\u8D25:", err.message);
  } finally {
    syncing = false;
  }
}
function startTimers() {
  setInterval(sync, TIMING.sync);
  setInterval(() => {
    if (state.ui.view === "dashboard") tickUptime();
  }, TIMING.uptime);
  setInterval(() => {
    if (state.ui.view === "dashboard") ping().catch(() => {
    });
  }, TIMING.ping);
  setInterval(() => {
    if (state.session) touchPresence().catch(() => {
    });
  }, TIMING.presence);
  setInterval(() => {
    if (state.session) pull().catch(() => {
    });
  }, TIMING.logPull);
  setInterval(() => {
    purgeIfAllowed();
  }, TIMING.logPurge);
}
function bindAppEvents() {
  on("session:changed", () => {
    renderNav();
    renderChatView();
    applyBackground();
  });
  on("settings:changed", renderNav);
  on("avatar:changed", () => {
    renderNav();
    renderChatView();
  });
  on("auth:login", () => {
    navigate("dashboard");
    renderNav();
    sync();
  });
  on("auth:register", () => {
    navigate("dashboard");
    renderNav();
    sync();
  });
  on("auth:logout", () => {
    renderNav();
    toast("\u5DF2\u9000\u51FA\u767B\u5F55", "info");
    navigate("files");
  });
  on("auth:password-changed", () => toast("\u5BC6\u7801\u5DF2\u66F4\u65B0", "ok"));
}
async function boot() {
  bindRouter();
  initAuthUI();
  initFilesUI();
  initUploadUI();
  initDashboardUI();
  initUsersUI();
  initNavAdminUI();
  initSettingsUI();
  initChatUI();
  initServerUI();
  initIconCarousel();
  mountPet();
  bindDismissals(["auth-modal", "add-user-modal", "reset-modal", "forgot-modal", "pass-modal", "preview-modal", "folder-modal"]);
  bindAppEvents();
  restoreSession();
  const oauthError = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("error_description") || new URLSearchParams(window.location.search).get("error_description");
  if (oauthError) {
    toast("\u767B\u5F55\u5931\u8D25\uFF1A" + translate(decodeURIComponent(oauthError).replace(/\+/g, " ")), "err", 6e3);
    history.replaceState(null, "", window.location.pathname);
  }
  watchSession();
  restoreSupabaseSession().catch(() => null);
  renderNav();
  applyBackground();
  navigate("files");
  try {
    await loadAll();
    await pull();
    subscribeRealtime();
    await ping();
    touchPresence().catch(() => {
    });
    renderNav();
    applyBackground();
    if (state.ui.view === "files") {
      renderFiles();
      updateStats();
    }
  } catch (err) {
    console.error("[app] \u521D\u59CB\u5316\u5931\u8D25:", err);
    toast("\u521D\u59CB\u5316\u5931\u8D25\uFF1A" + err.message, "err", 5e3);
  }
  startTimers();
  window.__FILEHUB_BOOTED__ = true;
  console.info(`${APP.name} v${APP.version} \u5DF2\u542F\u52A8 \xB7 \u76EE\u6807 ${TIMING.sync}ms \u540C\u6B65\u4E00\u6B21`);
}
window.addEventListener("unhandledrejection", (event) => {
  console.warn("[app] \u672A\u5904\u7406\u7684 Promise \u5F02\u5E38:", event.reason?.message || event.reason);
});
boot();
