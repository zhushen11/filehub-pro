/* ============================================================
   config.js · 配置层（最内层，无任何依赖）
   ------------------------------------------------------------
   所有"魔法数字"、外部地址、类型表都集中在这里，
   上层模块只引用常量，不再散落硬编码。
   ============================================================ */

export const APP = {
  name: 'FileHub Pro',
  version: '4.0.0',
  build: '2025-12'
};

/* ---------- Supabase ---------- */
export const SUPABASE = {
  url: 'https://cwkkcmtxxcecrehhhqax.supabase.co',
  // publishable key 可公开；真正的安全边界靠 RLS（见 supabase/init-new.sql）
  key: 'sb_publishable_aNIugzG6ex1wg_MAmmTxkA_F8ND0S_A',
  tables: { users: 'users', files: 'files', settings: 'settings', logs: 'logs', presence: 'presence', profiles: 'profiles', messages: 'messages' },
  // image=用户图片桶 yftop；doc=用户文档桶 yftxt；icons=系统图标桶 xttop；pet=桌宠素材桶 jbotai
  buckets: { image: 'yftop', doc: 'yftxt', icons: 'xttop', pet: 'jbotai' },
  iconFolder: 'pics',
  // 用户头像存 xttop/toxiang/（系统目录，界面备注“用户头像”），文件名用账号 uid
  avatarBucketKey: 'icons',
  avatarFolder: 'toxiang',
  avatarSize: 256,
  // 超管专属「服务器文件夹」面板可见的桶（key 对应 buckets）
  serverBuckets: [
    { key: 'image', name: 'yftop · 用户图片' },
    { key: 'doc', name: 'yftxt · 用户文档' },
    { key: 'icons', name: 'xttop · 系统图标' },
    { key: 'pet', name: 'jbotai · 桌宠素材' }
  ]
};

/* ---------- 登录方式 ----------
 * 四种入口全部由 Supabase Auth 颁发身份（bcrypt 存密码，前端不再接触哈希）：
 *   · 账号密码 / 手机号+密码 → 映射成内部邮箱走 signInWithPassword
 *   · 邮箱验证码 / GitHub   → 原生 Supabase Auth
 * 角色放在 profiles 表，由数据库 RLS 决定"能做什么"。
 * 手机号短信验证码需先在 Supabase 绑定短信服务商，默认关。
 */
export const AUTH = {
  password: true,       // 账号密码（内部邮箱映射）
  phonePassword: true,  // 手机号 + 密码（内部邮箱映射，无需短信）
  phoneOtp: false,      // 手机号 + 短信验证码：需先在 Supabase 绑定短信服务商，默认关
  emailOtp: true,       // 邮箱验证码，QQ 邮箱同样可用（Supabase Auth）
  github: true,         // GitHub OAuth（Supabase Auth）
  methodLabels: { password: '账号密码', phone: '手机号', email: '邮箱', github: 'GitHub' },
  otpCooldownMs: 60 * 1000,      // 重发验证码的冷却时间
  otpLength: 6,
  phoneDefaultRegion: '+86',     // 中国大陆号码，登录时自动补区号
  /* 用户名/手机号不是邮箱，映射到这两个内部域名下（不会真的发信） */
  accountDomain: 'acct.filehub.app',
  phoneDomain: 'phone.filehub.app',
  emailSuffixHint: '支持 QQ 邮箱 / 163 / Gmail 等任意邮箱',
  profileFallbackRole: 'user'    // 未建 profiles 表或没有记录时的默认角色
};

/* ---------- 业务限制 ---------- */
export const LIMITS = {
  maxFileSize: 500 * 1024 * 1024,       // 单文件上限
  directDownload: 50 * 1024 * 1024,     // 超过则改用新窗口直链
  maxBgSize: 15 * 1024 * 1024,          // 背景图原始大小上限
  bgMaxWidth: 1920,                     // 背景图压缩后最大宽度
  bgSkipBytes: 300 * 1024,              // 小于此体积且宽度达标则不重编码
  textPreviewBytes: 1024 * 1024,        // 文本在线预览上限
  textPreviewChars: 50000,              // 文本预览截断字符数
  storageQuota: 1024 * 1024 * 1024,     // 仪表盘按 1GB 估算占用
  logBuffer: 120,                       // 前端日志环形缓冲
  logRetentionMs: 30 * 60 * 1000,       // 日志只保留最近 30 分钟（后端触发器同步淘汰）
  chatLimit: 10,                        // 聊天只保留最新 10 条（后端触发器同步淘汰）
  presenceTtlMs: 2 * 60 * 1000          // 在线判定窗口
};

/* ---------- 轮询节奏（集中调优，避免定时器风暴） ---------- */
export const TIMING = {
  sync: 15000,        // 全量同步
  ping: 5000,         // 延迟探测（仅仪表盘可见时）
  uptime: 1000,       // 运行时长
  chart: 5000,        // 图表采样
  presence: 30000,    // 在线心跳
  iconRotate: 60000,  // 图标轮换
  iconRefresh: 5 * 60 * 1000,
  logPurge: 30 * 60 * 1000,      // 实时日志自动清理：每半小时一次
  logPull: 20000,      // 日志周期回拉兜底：每 20 秒对齐一次
  requestTimeout: 8000
};

export const STORAGE_KEYS = {
  session: 'filehub_session_v4',
  visitor: 'fh_vid',
  pet: 'filehub_pet_pos',
  petHidden: 'filehub_pet_hidden',
  userBg: 'filehub_bg_' // + username
};

/* ---------- 桌宠 ---------- */
export const PET = {
  enabled: true,
  talkHoldMs: 6000,      // 一句话停留时长
  talkEveryMs: 45000,      // 待机主动搭话间隔
  sleepAfterMs: 90000,   // 无交互多久进入睡眠
  panelRefreshMs: 8000,   // 面板打开时的刷新节奏
  // 单张透明立绘（新角色）；呼吸/浮动/弹跳等动态由 CSS 近似实现，无逐帧动作素材
  anim: {
    idle: 'assets/img/pet/char.png?v=4.3.7',  // 待机主立绘
    drag: 'assets/img/pet/char.png?v=4.3.7',  // 被抓起（同立绘，CSS 倾斜）
    sleep: 'assets/img/pet/char.png?v=4.3.7',  // 睡觉（同立绘，CSS 压暗）
    clicks: [],                            // 无点击差分帧，回应走 CSS 弹跳
    clickHoldMs: 900,                      // 点击回应停留时长
    fallback: 'assets/img/pet/char.png?v=4.3.7'  // 素材加载失败时的静态立绘
  }
};

/* ---------- 文件类型 ---------- */
export const TYPE_EXT = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'],
  video: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'flv', 'm4v'],
  text: ['txt', 'md', 'csv', 'json', 'log', 'html', 'css', 'js', 'xml'],
  doc: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx']
};

export const TYPE_ICON = {
  image: 'fa-file-image-o',
  video: 'fa-file-video-o',
  text: 'fa-file-text-o',
  doc: 'fa-file-text-o',
  other: 'fa-file-o'
};

export const TYPE_COLOR = {
  image: 'text-sky-400',
  video: 'text-violet-400',
  text: 'text-emerald-400',
  doc: 'text-orange-400',
  other: 'text-slate-400'
};

export const TYPE_LABEL = {
  image: '图片', video: '视频', text: '文本', doc: '文档', other: '其他'
};

/* ---------- 角色 ---------- */
export const ROLE = { SUPER: 'super', ADMIN: 'admin', USER: 'user' };

/* ---------- settings 表的键 ----------
 * 公开展示清单存在 settings 里（key=featured_files, value=文件 id 数组），
 * 好处是不用给 files 表加列、不用改表结构就能上线；
 * 游客视角只显示这份清单里的文件。
 */
export const SETTINGS_KEYS = {
  featured: 'featured_files',
  navLinks: 'nav_links',
  globalBg: 'global_bg'
};

/* ---------- 视图 ---------- */
export const VIEWS = ['files', 'dashboard', 'chat', 'privacy', 'settings', 'admin', 'users', 'navs', 'server'];

/* ---------- 背景预设 ---------- */
export const PRESET_BGS = [
  { name: '深邃蓝紫', css: 'linear-gradient(135deg,#0f172a,#1e1b4b 50%,#312e81)' },
  { name: '暗夜紫', css: 'linear-gradient(135deg,#0b0f1a,#2e1065 55%,#4c1d95)' },
  { name: '青绿森林', css: 'linear-gradient(135deg,#0f172a,#064e3b 55%,#065f46)' },
  { name: '暗红晚霞', css: 'linear-gradient(135deg,#1c1917,#7f1d1d 55%,#9f1239)' },
  { name: '深海蓝', css: 'linear-gradient(135deg,#082f49,#1e3a8a 55%,#155e75)' },
  { name: '石墨灰', css: 'linear-gradient(135deg,#111827,#1f2937 50%,#334155)' }
];

/* ---------- 内置导航（如需硬编码入口，往这里追加） ---------- */
export const NAV_PRESET = [];