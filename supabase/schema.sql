-- ============================================================
-- FileHub Pro · Supabase 结构与加固参考
-- ------------------------------------------------------------
-- 1~5 节是"现状结构"（若你的库已存在，可跳过，仅用于核对字段）。
-- 6 节起是"加固方案"，**默认全部注释掉**，因为它会收紧 anon 权限，
-- 执行前必须同步改前端（改为调用 login() RPC），否则登录会失效。
-- 建议先在测试项目验证，再动生产库。
-- ============================================================

-- ---------- 1. 用户 ----------
create table if not exists public.users (
  username    text primary key,
  pass_hash   text not null,
  role        text not null default 'user',   -- super / admin / user
  created_at  timestamptz not null default now()
);

-- ---------- 2. 文件元数据 ----------
create table if not exists public.files (
  id          text primary key,               -- 同时是 Storage 对象路径
  name        text not null,
  size        bigint not null default 0,
  type        text not null default 'other',  -- image / video / text / doc / other
  uploader    text,
  created_at  timestamptz not null default now()
);
create index if not exists files_created_at_idx on public.files (created_at desc);

-- ---------- 3. 全局设置（键值） ----------
create table if not exists public.settings (
  key   text primary key,
  value jsonb
);

-- ---------- 4. 运行日志 ----------
create table if not exists public.logs (
  id         uuid primary key default gen_random_uuid(),
  msg        text not null,
  type       text not null default 'info',
  username   text,
  created_at timestamptz not null default now()
);
create index if not exists logs_created_at_idx on public.logs (created_at desc);

-- ---------- 5. 在线会话 ----------
create table if not exists public.presence (
  vid         text primary key,
  username    text,
  last_active timestamptz not null default now()
);
create index if not exists presence_last_active_idx on public.presence (last_active desc);

-- ------------------------------------------------------------
-- 6. 加固方案（可选，需与前端改造配套）
-- ------------------------------------------------------------
-- 思路：
--   · users 表不对外暴露 pass_hash，登录走 SECURITY DEFINER 函数
--   · 写操作按"上传者 / 角色"限制
--   · 只读资源（files 列表、settings 的 global_bg）放开给 anon
--
-- 6.1 登录函数：只返回 username/role，不回传散列
-- create or replace function public.login(p_username text, p_hash text)
-- returns table (username text, role text)
-- language sql
-- security definer
-- set search_path = public
-- as $$
--   select u.username, u.role
--   from public.users u
--   where u.username = p_username and u.pass_hash = p_hash
--   limit 1;
-- $$;
-- revoke all on function public.login(text, text) from public;
-- grant execute on function public.login(text, text) to anon, authenticated;
--
-- 6.2 开户：注册与新增管理员都必须经过函数，避免前端直接 insert 提权
-- create or replace function public.register_user(p_username text, p_hash text)
-- returns void
-- language plpgsql
-- security definer
-- as $$
-- begin
--   if exists (select 1 from public.users where username = p_username) then
--     raise exception '用户名已存在';
--   end if;
--   insert into public.users (username, pass_hash, role) values (p_username, p_hash, 'user');
-- end;
-- $$;
--
-- create or replace function public.create_admin(p_actor text, p_actor_hash text, p_username text, p_hash text)
-- returns void
-- language plpgsql
-- security definer
-- as $$
-- begin
--   if not exists (
--     select 1 from public.users
--     where username = p_actor and pass_hash = p_actor_hash and role = 'super'
--   ) then
--     raise exception '无权限';
--   end if;
--   insert into public.users (username, pass_hash, role) values (p_username, p_hash, 'admin');
-- end;
-- $$;
--
-- 6.3 开启 RLS
-- alter table public.users     enable row level security;
-- alter table public.files     enable row level security;
-- alter table public.settings  enable row level security;
-- alter table public.logs      enable row level security;
-- alter table public.presence  enable row level security;
--
-- 6.4 策略示例
-- drop policy if exists users_read_public on public.users;
-- create policy users_read_public on public.users
--   for select to anon, authenticated
--   using (true);                       -- 只允许读 username/role：靠列级权限控制
-- revoke select (pass_hash) on public.users from anon, authenticated;
--
-- drop policy if exists files_read_all on public.files;
-- create policy files_read_all on public.files for select to anon, authenticated using (true);
--
-- drop policy if exists files_insert_self on public.files;
-- create policy files_insert_self on public.files for insert to authenticated
--   with check (uploader = current_setting('request.jwt.claims', true)::json->>'sub');
--
-- drop policy if exists logs_read on public.logs;
-- create policy logs_read on public.logs for select to anon, authenticated using (true);
-- create policy logs_insert on public.logs for insert to anon, authenticated with check (true);
--
-- 6.5 Storage 桶
-- insert into storage.buckets (id, name, public) values ('files', 'files', true)
--   on conflict (id) do nothing;
-- insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
--   on conflict (id) do nothing;

-- ============================================================
-- 提醒：在 RLS 真正收紧之前，任何拿到 publishable key 的人
-- 都能直接读写这五张表。请勿存放敏感文件。
-- ============================================================