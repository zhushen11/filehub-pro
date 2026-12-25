# FileHub Pro v4 · 分层架构版

**线上地址**：https://zhushen11.github.io/filehub-pro/ ｜ **仓库**：https://github.com/zhushen11/filehub-pro
（GitHub Pages · main 分支根目录发布，已含 `.nojekyll`）

原 `index.html` 是「一个文件装下全部」的单体页面：结构、样式、配置、数据访问、业务规则、视图渲染、定时任务混在 ~1550 行里，
本次按**分层解耦**重写为 28 个模块，功能与界面保持一致，同时修掉了若干真实缺陷（详见同目录 `代码审查与重构说明.md`）。

---

## 一、分层结构

```
index.html                     只留结构（骨架 + 第三方 CDN）
assets/
├─ css/app.css                 表现层：纯视觉，不含业务状态
├─ img/icon.png                图标（原来在 HTML 里内嵌了两份 base64，共 43KB）
└─ js/
   ├─ config.js                ① 配置层：地址/常量/类型表/轮询节奏
   ├─ utils.js                 ② 工具层：格式化、转义、校验、异步控制
   ├─ core/store.js            ③ 状态层：单一数据源 + 事件总线
   ├─ data/                    ④ 数据访问层：只和 Supabase 打交道
   │  ├─ client.js             客户端单例、统一错误处理、请求计数
   │  ├─ userRepo.js
   │  ├─ fileRepo.js
   │  ├─ settingsRepo.js
   │  ├─ logRepo.js
   │  └─ presenceRepo.js
   ├─ services/                ⑤ 业务层：规则、流程、权限、编排
   │  ├─ permission.js         权限策略（纯函数）
   │  ├─ authService.js        登录/注册/改密/会话
   │  ├─ userService.js        用户管理
   │  ├─ fileService.js        上传/下载/删除/查询
   │  ├─ settingsService.js    背景与导航设置
   │  ├─ logService.js         日志缓冲/去重/订阅
   │  └─ monitorService.js     延迟/在线/采样
   ├─ ui/                      ⑥ 视图层：只读状态、只画界面
   │  ├─ navUI.js  authUI.js  filesUI.js  uploadUI.js
   │  ├─ dashboardUI.js  usersUI.js  navAdminUI.js
   │  ├─ settingsUI.js  iconCarousel.js  modal.js  toast.js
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

## 二、部署

纯静态，无构建步骤：

1. 整个 `filehub-pro/` 目录推到仓库；
2. GitHub Pages / Vercel / 任意静态托管指向 `index.html`；
3. 因为用了 ES Module，**必须通过 http(s) 访问**，双击 `file://` 打开会被浏览器的模块 CORS 策略拦住。

依赖的 CDN：Tailwind（仅用它做原子类）、FontAwesome 4.7、Chart.js 4、supabase-js 2。
加载失败时页面顶部会出现红色提示条（`#boot-error`），不会白屏。

**已知 CDN 风险**：Tailwind 官方 CDN 是「开发用」版本，生产环境建议改用 CLI 构建出静态 CSS（约 20KB），本项目已把业务样式放进 `app.css`，替换成本很低。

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