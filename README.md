# FileHub Pro v4 · 分层架构版

**线上地址**：https://zhushen11.github.io/filehub-pro/ ｜ **仓库**：https://github.com/zhushen11/filehub-pro
（GitHub Pages · main 分支根目录发布，已含 `.nojekyll`）

原 `index.html` 是「一个文件装下全部」的单体页面：结构、样式、配置、数据访问、业务规则、视图渲染、定时任务混在 ~1550 行里，
本次按**分层解耦**重写为 28 个模块，功能与界面保持一致，同时修掉了若干真实缺陷（详见同目录 `代码审查与重构说明.md`）。

---

## 一、分层结构

```
index.html                     只留结构（骨架 + 第三方依赖引用）
assets/vendor/                 第三方依赖的内置副本（Tailwind/FA/Chart.js/supabase-js）
assets/
├─ css/app.css                 表现层：纯视觉，不含业务状态
├─ css/pet.css                 桌宠样式（独立文件，删掉即整体下线）
├─ img/icon.svg                图标（原来在 HTML 里内嵌了两份 base64，共 43KB）
├─ img/pet/char.png            桌宠立绘（透明底单图，呼吸/弹跳由 CSS 实现）
└─ js/
   ├─ config.js                ① 配置层：地址/常量/类型表/轮询节奏
   ├─ utils.js                 ② 工具层：格式化、转义、校验、异步控制
   ├─ core/store.js            ③ 状态层：单一数据源 + 事件总线
   ├─ data/                    ④ 数据访问层：只和 Supabase 打交道
   │  ├─ client.js             客户端单例、统一错误处理、请求计数
   │  ├─ userRepo.js
   │  ├─ profileRepo.js        第三方登录用户的角色档案
   │  ├─ fileRepo.js
   │  ├─ settingsRepo.js
   │  ├─ logRepo.js
   │  └─ presenceRepo.js
   ├─ services/                ⑤ 业务层：规则、流程、权限、编排
   │  ├─ permission.js         权限策略（纯函数）
   │  ├─ authService.js        四种登录方式/注册/改密/会话
   │  ├─ supabaseAuth.js       Supabase Auth 封装 + 错误翻译
   │  ├─ userService.js        用户管理
   │  ├─ fileService.js        上传/下载/删除/查询
   │  ├─ settingsService.js    背景与导航设置
   │  ├─ logService.js         日志缓冲/去重/订阅
   │  └─ monitorService.js     延迟/在线/采样
   ├─ ui/                      ⑥ 视图层：只读状态、只画界面
   │  ├─ navUI.js  authUI.js  filesUI.js  uploadUI.js
   │  ├─ dashboardUI.js  usersUI.js  navAdminUI.js
   │  ├─ settingsUI.js  iconCarousel.js  modal.js  toast.js
   ├─ pet/                      ⑧ 桌宠（自带一套与 ui 同层的小分层）
   │  ├─ petEngine.js           状态机：idle/talk/drag/sleep/alert（纯逻辑）
   │  ├─ petAssistant.js        助理逻辑：聚合状态、生成台词、状态行
   │  └─ petUI.js               视图：立绘、气泡、拖拽、三标签面板
   └─ app.js                   ⑦ 组装层：初始化、路由、事件编排、定时任务
supabase/schema.sql            数据库结构与 RLS 加固参考（可选）
```

### 依赖方向（只允许向下依赖）

```
app ──► ui ──► services ──► data ──► config
 │      │         │           │
 └──────┴────► core/store ◄───┘   （state 只被 services 写，ui 只读）
```

具体约束：

| 层 | 可以做什么 | 不可以做什么 |
|---|---|---|
| config | 定义常量 | 引用任何其他模块 |
| utils | 纯函数 | 读写全局状态、发请求 |
| core/store | 保存状态、广播事件 | 发请求、操作 DOM |
| data | 拼查询、收发数据 | 判断权限、改界面 |
| services | 业务规则、调用多个 repo | 直接碰 DOM |
| ui | 读 state、绑定事件、渲染 | 直接调 Supabase、直接改 state |
| app | 组装、路由、定时器 | 写具体业务规则 |

### 一次「上传」的调用链

```
uploadUI (拖拽/选择)
  └─► fileService.uploadFiles(hooks)
        ├─► fileRepo.uploadObject()   → Storage
        ├─► fileRepo.insert()         → files 表
        └─► setFiles()                → store 广播 files:changed
                                          └─► filesUI.renderFiles() / dashboardUI 重算
```

任何一层都可以被替换或单测：比如把 `fileRepo` 换成 mock，`fileService` 的流程照样能跑。

---

## 一之二、桌宠助手（dsh-pet 的网页版替身）

原来的 dsh-pet 是 DSH 插件：宿主半边要开 Electron 窗口、通过本地桥接读 Harness 的任务状态，
浏览器里那套界面同样靠桥接喂数据。**GitHub Pages 只有静态文件，没有进程也没有桥接**，
所以插件整体搬不过来；这里做的是「替身版」——保留宠物的形态与动作，把要看的三样东西
直接接到本站已有的 Supabase 数据上，不依赖任何本地进程。

| 它替你看什么 | 数据来源 | 刷新方式 |
|---|---|---|
| 运行状态（连接/延迟/在线数/文件数/占用/运行时长/请求数） | `store.metrics` + `files` 表 + ping | 面板打开时 8s 轮询 |
| 在线用户（谁在线、几个标签页、多久前活跃、哪个是我） | `presence` 表（2 分钟窗口，按用户名归并） | 同上 |
| 实时运行日志 | `logs` 表 + Supabase Realtime 订阅 | 推送即时，无需轮询 |

动作与互动：

- **待机**：呼吸式上下浮动；90 秒无操作会变暗「睡着」，点一下醒来
- **单击**：跳一下 + 说一句（回应内容取自当前状态）
- **拖拽**：可拖到任意位置，位置记在 `localStorage`，刷新后原地待命
- **双击 / 点气泡「看状态」**：打开面板，三个标签页切换
- **出错时**：连接断开、日志出现 error/warn 会抖一下并主动播报
- **移动端**：体积缩小，面板变成底部抽屉（全宽）
- **收起**：面板底部「让它休息」可隐藏，右下角留一个小爪印召回

关闭方式：`assets/js/config.js` 里 `PET.enabled = false`（整块下线），
或删掉 `index.html` 里 `pet.css` 的 `<link>` 与 `app.js` 里的 `mountPet()`。
调参同样在 `config.js` 的 `PET` 段：说话停留时长、主动搭话间隔、多久睡着、面板刷新节奏。

---

## 一之三、四种登录方式

登录弹窗顶部有四个入口，共用同一套会话（`sessionStorage` 里的 `filehub_session_v4`）：

| 方式 | 走的通道 | 现在能不能用 | 备注 |
|---|---|---|---|
| 账号密码 | 本站 `users` 表（旧数据原样保留） | ✅ 立刻可用 | 原有账号、角色、用户管理都不受影响 |
| 邮箱验证码 | Supabase Auth `signInWithOtp` | ✅ 可用（默认 Email 通道） | QQ / 163 / Gmail 都行，首次登录自动建号 |
| GitHub | Supabase Auth `signInWithOAuth` | ⚠️ 需在 Supabase 后台配 OAuth App | 见下方三步 |
| 手机号 + 密码 | 同一个 `users` 表，手机号就是账号 | ✅ 立刻可用，无需短信服务商 | 首次用「用手机号注册」设密码；忘记密码需管理员重置 |
| 手机号 + 短信验证码（预留） | Supabase Auth `signInWithOtp({ phone })` | ⛔ 默认关闭（`AUTH.phoneOtp`） | Supabase 不自带国内短信通道，要接阿里云/腾讯云才有意义 |

### 需要你在 Supabase 后台做的配置

**A. GitHub 登录（一次配置，永久生效）**

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App
   - Homepage URL：`https://zhushen11.github.io/filehub-pro/`
   - Authorization callback URL：`https://gykqzvmjohilsxzopdwe.supabase.co/auth/v1/callback`
2. 复制 Client ID / 生成 Client Secret
3. Supabase → Authentication → Providers → GitHub：粘贴 ID + Secret，Save
4. Supabase → Authentication → URL Configuration → Redirect URLs 加上
   `https://zhushen11.github.io/filehub-pro/`

**B. 手机号：默认走「手机号 + 密码」，不需要短信**

- 登录：手机号 + 密码，账号就是 11 位手机号（`+86` / 空格会自动清掉）
- 注册：登录框点「用手机号注册」，或直接在注册页填手机号，密码照旧
- 忘记密码：让管理员在「用户管理」里重置，或以后接邮箱找回

短信验证码那条通道（`AUTH.phoneOtp`）代码保留但默认关闭：Supabase 要 Twilio / Vonage 这类境外
服务商，国内号码送达率一般还按条计费。真要开，控制台路径 Authentication → Providers → Phone，
再把 `config.js` 的 `phoneOtp` 改成 `true`。

**C. profiles 表（角色存放处）**

Supabase → SQL Editor 里执行 `supabase/auth-login.sql`（一次）。作用是：
第三方登录的用户自动建档、默认角色 `user`；
没执行也不会报错，只是所有人都按普通用户处理。

提权（例如把某个邮箱设成超级管理员）在 SQL Editor 里执行：

```sql
update public.profiles set role = 'super' where email = 'your@qq.com';
```

### 代码位置

- `services/supabaseAuth.js`：SDK 薄封装 + 英文错误翻译成中文（未开通/频率限制/验证码过期等）
- `services/authService.js`：四种方式统一映射成 `{ username, role, method }` 会话
- `ui/authUI.js`：四个页签的交互、验证码 60 秒倒计时
- `data/profileRepo.js`：读角色，表不存在时静默降级
- `supabase/auth-login.sql`：profiles 表 + 自动建档触发器 + RLS

---

## 一之四、游客视角与权限矩阵

### 游客（未登录）看到什么

- **只显示管理员勾选"对外展示"的文件**（卡片左上角带 ⭐ 公开中）；其余文件在游客视角完全不出现。
- 顶部「共享文件 / 存储总量」按游客可见范围统计，不会把私有文件的数量和体积漏出来。
- 「运行状态」页对游客隐藏（那里有在线用户、运行日志）；点它会被拦下并提示先登录。
- 文件为空时的文案也不一样：游客看到「这里还没有对外公开的内容 · 登录后可以看到全部文件」。

### 怎么设置公开

管理员 / 超级管理员登录后，每张文件卡片多一个 ⭐ 按钮：点亮 = 对外展示，点灭 = 收回。
清单存在 `settings` 表 `key=featured_files`（值为文件 id 数组），所以**不需要给 `files` 表加列、不用改表结构**。
删除文件时若它在清单里，会自动摘掉，避免游客看到点不开的幽灵卡片。

### 权限矩阵

| 能力 | 超级管理员 | 普通管理员 | 普通用户 | 游客 |
|---|---|---|---|---|
| 浏览/下载全部文件 | ✅ | ✅ | ✅ | ❌ 仅公开内容 |
| 上传文件 | ✅ | ✅ | ✅ | ❌ |
| 设为对外展示 | ✅ | ✅ | ❌ | ❌ |
| 删除文件 | 全部 | 普通用户的 + 自己的 | 仅自己的 | ❌ |
| 查看用户管理 | ✅ 全部账号 | ✅ 仅普通用户 | ❌ | ❌ |
| 新增管理员 | ✅ | ❌ | ❌ | ❌ |
| 设为管理员 / 降为普通用户 | ✅（不含自己和超管） | ❌ | ❌ | ❌ |
| 重置他人密码 | ✅（不含超管） | ✅ 仅普通用户 | ❌ | ❌ |
| 删除账号 | ✅（不含自己和超管） | ✅ 仅普通用户 | ❌ | ❌ |
| 全局背景 / 自定义导航 | ✅ | ❌ | ❌ | ❌ |

> 这些是**界面级**约束。真正的安全边界在 Supabase 的 RLS 与 Storage 策略上，见「安全债」一节的说明。

---

## 二、部署

**首屏只加载一个打包产物**：`assets/js/app.bundle.js`（由 45 个 ES 模块合成，esbuild 一次打包）。
原因是 GitHub Pages 的 CDN 会偶发对单个文件返回 503，模块化时任意一个模块挂掉整个应用就白屏；
合成一个请求后，这类故障面从 45 个降到 1 个，弱网下也少了几十次串行往返。

改完 `assets/js/` 下的模块后重新打包：

```bash
bash tools/build.sh      # 内部调用 npx esbuild@0.24.0，产物 assets/js/app.bundle.js
```

源码模块保持原样留在 `assets/js/`（`index.html` 不再直接引用 `app.js`，只用打包产物）。

纯静态，无构建步骤：

1. 整个 `filehub-pro/` 目录推到仓库；
2. GitHub Pages / Vercel / 任意静态托管指向 `index.html`；
3. 因为用了 ES Module，**必须通过 http(s) 访问**，双击 `file://` 打开会被浏览器的模块 CORS 策略拦住。

第三方依赖：Tailwind（仅用它做原子类）、FontAwesome 4.7、Chart.js 4、supabase-js 2。

**这四个依赖已全部下载到 `assets/vendor/` 并改为本地引用**，`index.html` 里只保留 CDN 作为兜底
（本地文件加载失败时才回头找 CDN）。原因很实际：国内网络访问 `cdn.tailwindcss.com`、
`cdn.jsdelivr.net` 经常超时或被拦，而 supabase-js 一旦没下来，`data/client.js` 在模块加载阶段就会抛错，
整个应用直接白屏——这正是把站点发给别人后出现的第一个问题。

验证方式：用 headless 浏览器把这两个域名全部 abort，页面仍能正常启动（0 次 CDN 请求、11 个文件卡片、桌宠面板可用）。

初始化失败时顶部会出现红色提示条，并写明缺的是哪个库：
`依赖未加载：Supabase SDK（本地副本与 CDN 都失败了，请检查网络）`。

**残留风险**：Tailwind 官方 CDN 是「开发用」版本（体积约 400KB），生产环境更优的做法是用 CLI 预编译出静态 CSS（约 20KB）。本项目业务样式已全部放进 `app.css`，替换成本很低，属于可选优化。

---

## 三、数据库

沿用现有结构，字段名未改（`users / files / settings / logs / presence`），**不需要迁移数据**。

改动只有一处读法：不再 `select('*')`，而是显式列名，避免把 `pass_hash` 拉进浏览器：

```js
// data/userRepo.js
db.from('users').select('username,role')...
```

`schema.sql` 里给了 RLS 加固方案（含 RPC 登录函数），默认注释掉。**上线前请先看「安全债」一节**。

---

## 四、安全债（必须知道）

前端的权限判断（`services/permission.js`）只决定「按钮给不给你点」，**不是安全边界**。当前架构有三个必须处理的点：

1. **密码散列可被匿名读取**
   只要 `users` 表对 anon 开放 `select`，任何人都能拿 publishable key 拉走全表 `pass_hash`（当前是 `cyrb53` 类快速散列，无盐）。
   加固：`schema.sql` 中把 `users` 的 select 收窄为 `username, role, created_at`，登录改走 `login(p_username, p_hash)` 这个 `SECURITY DEFINER` 函数。
2. **角色可伪造**
   `sessionStorage` 里的 `role` 是前端自己写的，改一行就是超管。真正的写权限必须由 RLS 判定，
   例如「删除 files 行」要求 `uploader = current_setting('request.jwt.claims')` 或管理员身份。
3. **散列算法**
   如果要长期用，建议直接换 Supabase Auth（邮箱/手机号登录），或在 Edge Function 里用 bcrypt/argon2。
   保留旧算法只是为了**不破坏已有账号**，不是因为它安全。

在这三项落地之前，请把它当作「内网/小圈子工具」，不要放真实敏感文件。

---

## 五、约定 & 扩展方法

**新增一个页面**

1. `config.js` 的 `VIEWS` 加名字；
2. `index.html` 加 `<div id="view-xxx" class="hidden fade-in">`；
3. `permission.js` 的 `canAccessView` 加分支；
4. 新建 `ui/xxxUI.js`，导出 `initXxxUI()` / `renderXxx()`；
5. `app.js` 的 `navigate()` 里挂上渲染函数。

**新增一个数据表**

1. `config.js` 的 `SUPABASE.tables` 登记表名；
2. `data/xxxRepo.js` 写查询，统一用 `unwrap()` 转错误；
3. 业务规则放 `services/`，界面只订阅事件。

**禁止事项**

- 不要在 `ui/` 里 `import { db }`；
- 不要用 `innerHTML` 拼用户输入而不 `escapeHtml`；
- 不要用 inline `onclick="fn('${id}')"`（本项目已全部改为 `data-*` + 事件委托）；
- 不要在 `ui/` 里 `state.xxx = ...`，要走 store 的 setter。

---

## 六、定时任务一览

集中配置在 `config.js → TIMING`，避免原来「1 秒一次 ping + 2 秒全量同步」的定时器风暴：

| 任务 | 周期 | 说明 |
|---|---|---|
| 全量同步 | 15s | 内容无变化时不触发重绘（store 做了签名比对） |
| 延迟探测 | 5s | 仅仪表盘可见时 |
| 运行时长 | 1s | 只改一个文本节点 |
| 在线心跳 | 30s | presence upsert |
| 日志清理 | 30min | 失败只告警 |

并发保护：`sync()` 用 `syncing` 标志避免重入。