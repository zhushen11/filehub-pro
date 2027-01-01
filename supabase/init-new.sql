-- ============================================================
-- FileHub Pro · 新项目初始化脚本（空项目从零执行）
-- 后端项目：yongfu（cwkkcmtxxcecrehhhqax）
-- 桶：yftop=用户图片  yftxt=用户文档  xttop=系统图标  jbotai=桌宠素材
-- 执行：SQL Editor 整段跑；或用 postgres 连接串直连执行。
-- ============================================================

-- ---------- 1. 表结构 ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  phone         text,
  display_name  text,
  role          text not null default 'user' check (role in ('super', 'admin', 'user')),
  created_at    timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);

create table if not exists public.files (
  id          text primary key,
  name        text not null,
  size        bigint not null default 0,
  type        text not null default 'other',
  uploader    text,
  is_public   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists files_created_at_idx on public.files (created_at desc);

create table if not exists public.settings (
  key   text primary key,
  value jsonb
);

create table if not exists public.logs (
  id         uuid primary key default gen_random_uuid(),
  msg        text not null,
  type       text not null default 'info',
  username   text,
  created_at timestamptz not null default now()
);
create index if not exists logs_created_at_idx on public.logs (created_at desc);

create table if not exists public.presence (
  vid         text primary key,
  username    text,
  last_active timestamptz not null default now()
);
create index if not exists presence_last_active_idx on public.presence (last_active desc);

-- ---------- 2. 角色判定函数 ----------
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user');
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin', 'super');
$$;

create or replace function public.is_super()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() = 'super';
$$;

-- ---------- 3. 新用户自动建档触发器 ----------
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  nick text;
  has_super boolean;
begin
  select exists (select 1 from public.profiles where role = 'super') into has_super;
  nick := coalesce(
    nullif(new.raw_user_meta_data ->> 'user_name', ''),
    nullif(new.raw_user_meta_data ->> 'preferred_username', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  insert into public.profiles (id, email, phone, display_name, role)
  values (new.id, new.email, new.phone, left(nullif(nick, ''), 20),
          case when has_super then 'user' else 'super' end)
  on conflict (id) do update
    set email = excluded.email,
        phone = coalesce(excluded.phone, public.profiles.phone),
        display_name = coalesce(public.profiles.display_name, excluded.display_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- ---------- 4. RLS 开关 ----------
alter table public.profiles enable row level security;
alter table public.files    enable row level security;
alter table public.settings enable row level security;
alter table public.logs     enable row level security;
alter table public.presence enable row level security;

-- ---------- 5. profiles 策略 ----------
drop policy if exists profiles_read_self  on public.profiles;
drop policy if exists profiles_read_admin on public.profiles;
drop policy if exists profiles_update_self on public.profiles;
drop policy if exists profiles_update_super on public.profiles;

create policy profiles_read_self on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_read_admin on public.profiles
  for select to authenticated using (public.is_admin());
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());
create policy profiles_update_super on public.profiles
  for update to authenticated
  using (public.is_super() and id <> auth.uid() and role <> 'super')
  with check (public.is_super() and id <> auth.uid() and role in ('admin', 'user'));

-- ---------- 6. files 策略 ----------
drop policy if exists files_read_anon     on public.files;
drop policy if exists files_read_authed   on public.files;
drop policy if exists files_insert_authed on public.files;
drop policy if exists files_update_admin  on public.files;
drop policy if exists files_delete_scoped on public.files;

create policy files_read_anon on public.files
  for select to anon using (is_public);
create policy files_read_authed on public.files
  for select to authenticated using (true);
create policy files_insert_authed on public.files
  for insert to authenticated with check (auth.uid() is not null);
create policy files_update_admin on public.files
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy files_delete_scoped on public.files
  for delete to authenticated
  using (
    public.is_admin()
    or uploader = (select display_name from public.profiles where id = auth.uid())
  );

-- ---------- 7. settings 策略 ----------
drop policy if exists settings_read_public on public.settings;
drop policy if exists settings_write_admin on public.settings;

create policy settings_read_public on public.settings
  for select to anon, authenticated
  using (key in ('global_bg', 'nav_links', 'featured_files'));
create policy settings_write_admin on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- 8. logs / presence 策略 ----------
drop policy if exists logs_read_auth  on public.logs;
drop policy if exists logs_write_auth on public.logs;
drop policy if exists logs_delete_admin on public.logs;

create policy logs_read_auth on public.logs
  for select to authenticated using (true);
create policy logs_write_auth on public.logs
  for insert to authenticated with check (true);
create policy logs_delete_admin on public.logs
  for delete to authenticated using (public.is_admin());

drop policy if exists presence_auth_all on public.presence;
create policy presence_auth_all on public.presence
  for all to authenticated using (true) with check (true);

-- ---------- 9. 基础表授权 ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.files    to authenticated;
grant select on public.settings to anon, authenticated;
grant insert, update, delete on public.settings to authenticated;
grant select, insert, delete on public.logs     to authenticated;
grant select, insert, update, delete on public.presence to authenticated;
grant update (role, display_name, email, phone) on public.profiles to authenticated;

-- ---------- 10. 注册函数（普通用户，触发器建档） ----------
create or replace function public.fh_register(p_name text, p_password text, p_email text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  uid uuid := gen_random_uuid();
  mail text := lower(coalesce(nullif(p_email, ''), lower(p_name) || '@acct.filehub.app'));
begin
  if length(coalesce(p_name, '')) < 3 then
    raise exception '账号名至少 3 位';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;
  if exists (select 1 from auth.users where email = mail) then
    raise exception '该账号已存在';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('user_name', p_name), '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true),
          'email', now(), now(), now());
end;
$$;

-- 注册前查重：邮箱 / 昵称是否已存在（anon 可调，仅返回布尔），防止重复注册顶替已有账号
create or replace function public.fh_email_exists(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users where lower(coalesce(email, '')) = lower(coalesce(p_email, '')));
$$;

create or replace function public.fh_name_exists(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where display_name = trim(coalesce(p_name, '')));
$$;

-- 注册补写失败：清理刚建的半成品号（仅本人、10 分钟内创建；老账号删不掉）
create or replace function public.fh_delete_self_fresh()
returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  created timestamptz;
begin
  if uid is null then raise exception '未登录'; end if;
  select created_at into created from auth.users where id = uid;
  if created is null then return; end if;
  if created < now() - interval '10 minutes' then
    raise exception '该账号已注册，不能自动删除';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- ---------- 11. 管理 RPC ----------
create or replace function public.fh_admin_create_user(p_name text, p_password text, p_email text default null)
returns uuid
language plpgsql security definer set search_path = public, extensions
as $$
declare
  uid uuid := gen_random_uuid();
  mail text := coalesce(nullif(lower(p_email), ''), lower(p_name) || '@acct.filehub.app');
begin
  if not public.is_super() then
    raise exception '只有超级管理员可以新增管理员';
  end if;
  if length(coalesce(p_name, '')) < 3 then
    raise exception '账号名至少 3 位';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;
  if exists (select 1 from auth.users where email = mail) then
    raise exception '该账号已存在';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('user_name', p_name), '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true),
          'email', now(), now(), now());

  update public.profiles set role = 'admin' where id = uid;
  return uid;
end;
$$;

create or replace function public.fh_admin_set_password(p_uid uuid, p_password text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
begin
  if not public.is_super() then
    raise exception '无权限重置密码';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;
  if exists (select 1 from public.profiles where id = p_uid and role = 'super') then
    raise exception '不能重置其他超级管理员的密码';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_uid;
end;
$$;

create or replace function public.fh_admin_delete_user(p_uid uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  target_role text;
begin
  select role into target_role from public.profiles where id = p_uid;
  if p_uid = auth.uid() then
    raise exception '不能删除自己';
  end if;
  if target_role = 'super' then
    raise exception '不能删除超级管理员';
  end if;
  if not public.is_super() and not (public.my_role() = 'admin' and target_role = 'user') then
    raise exception '无权限删除该账号';
  end if;
  delete from auth.users where id = p_uid;
end;
$$;

revoke all on function public.fh_register(text, text, text) from anon, public;
revoke all on function public.fh_admin_create_user(text, text, text) from anon, public;
revoke all on function public.fh_admin_set_password(uuid, text)  from anon, public;
revoke all on function public.fh_admin_delete_user(uuid)         from anon, public;
revoke all on function public.fh_delete_self_fresh()            from anon, public;
grant execute on function public.fh_register(text, text, text) to anon, authenticated;
grant execute on function public.fh_email_exists(text) to anon, authenticated;
grant execute on function public.fh_name_exists(text) to anon, authenticated;
grant execute on function public.fh_delete_self_fresh()         to authenticated;
grant execute on function public.fh_admin_create_user(text, text, text) to authenticated;
grant execute on function public.fh_admin_set_password(uuid, text)  to authenticated;
grant execute on function public.fh_admin_delete_user(uuid)         to authenticated;

-- ---------- 12. 存储桶策略 ----------
-- 用户文件桶：yftop(图片) / yftxt(文档)；登录用户可读可写，删除限管理员
drop policy if exists "yftop_auth_read"   on storage.objects;
drop policy if exists "yftop_auth_write"  on storage.objects;
drop policy if exists "yftop_auth_update" on storage.objects;
drop policy if exists "yftop_auth_delete" on storage.objects;
drop policy if exists "yftxt_auth_read"   on storage.objects;
drop policy if exists "yftxt_auth_write"  on storage.objects;
drop policy if exists "yftxt_auth_update" on storage.objects;
drop policy if exists "yftxt_auth_delete" on storage.objects;

create policy "yftop_auth_read"   on storage.objects for select to authenticated using (bucket_id = 'yftop');
create policy "yftop_auth_write"  on storage.objects for insert to authenticated with check (bucket_id = 'yftop');
create policy "yftop_auth_update" on storage.objects for update to authenticated using (bucket_id = 'yftop');
create policy "yftop_auth_delete" on storage.objects for delete to authenticated using (bucket_id = 'yftop' and public.is_admin());

create policy "yftxt_auth_read"   on storage.objects for select to authenticated using (bucket_id = 'yftxt');
create policy "yftxt_auth_write"  on storage.objects for insert to authenticated with check (bucket_id = 'yftxt');
create policy "yftxt_auth_update" on storage.objects for update to authenticated using (bucket_id = 'yftxt');
create policy "yftxt_auth_delete" on storage.objects for delete to authenticated using (bucket_id = 'yftxt' and public.is_admin());

-- 系统图标桶 xttop：匿名可读（轮播列目录），登录用户可写，删除限管理员
drop policy if exists "xttop_anon_read"   on storage.objects;
drop policy if exists "xttop_auth_write"  on storage.objects;
drop policy if exists "xttop_auth_update" on storage.objects;
drop policy if exists "xttop_auth_delete" on storage.objects;

create policy "xttop_anon_read"   on storage.objects for select to anon, authenticated using (bucket_id = 'xttop');
create policy "xttop_auth_write"  on storage.objects for insert to authenticated with check (bucket_id = 'xttop');
create policy "xttop_auth_update" on storage.objects for update to authenticated using (bucket_id = 'xttop');
create policy "xttop_auth_delete" on storage.objects for delete to authenticated using (bucket_id = 'xttop' and public.is_admin());
-- 本人可删除自己上传到头像目录 toxiang/ 的对象（换头像时先删旧图）；
-- 头像文件名即账号 uid，按路径文件名比对，规避 owner/owner_id 列类型差异
create policy "xttop_avatar_owner_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'xttop'
    and name like 'toxiang/%'
    and replace(split_part(name, '/', 2), '.webp', '') = auth.uid()::text
  );

-- 桌宠素材桶 jbotai：登录用户可读可写，删除限管理员
drop policy if exists "jbotai_auth_read"   on storage.objects;
drop policy if exists "jbotai_auth_write"  on storage.objects;
drop policy if exists "jbotai_auth_update" on storage.objects;
drop policy if exists "jbotai_auth_delete" on storage.objects;

create policy "jbotai_auth_read"   on storage.objects for select to authenticated using (bucket_id = 'jbotai');
create policy "jbotai_auth_write"  on storage.objects for insert to authenticated with check (bucket_id = 'jbotai');
create policy "jbotai_auth_update" on storage.objects for update to authenticated using (bucket_id = 'jbotai');
create policy "jbotai_auth_delete" on storage.objects for delete to authenticated using (bucket_id = 'jbotai' and public.is_admin());

-- ---------- 13. 超管账号 123456 / 123456 ----------
do $$
declare
  uid  uuid := gen_random_uuid();
  mail text := '123456@acct.filehub.app';
begin
  if not exists (select 1 from auth.users where email = mail) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
      extensions.crypt('123456', extensions.gen_salt('bf')), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('user_name', '123456'), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
            jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true),
            'email', now(), now(), now());

    insert into public.profiles (id, email, display_name, role)
    values (uid, mail, '123456', 'super')
    on conflict (id) do update set role = 'super', display_name = excluded.display_name;
  end if;
end $$;

-- ---------- 14. settings 初始记录 ----------
insert into public.settings (key, value) values
  ('featured_files', '[]'::jsonb),
  ('nav_links', '[]'::jsonb)
on conflict (key) do nothing;

-- ---------- 15. 聊天消息表（全局只保留最新 10 条，触发器自动淘汰最旧） ----------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  sender     text not null,
  sender_id  uuid references auth.users (id) on delete cascade,
  content    text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_created_at_idx on public.messages (created_at desc);

alter table public.messages enable row level security;

drop policy if exists messages_read_auth on public.messages;
drop policy if exists messages_insert_auth on public.messages;
drop policy if exists messages_delete_scoped on public.messages;

create policy messages_read_auth on public.messages
  for select to authenticated using (true);
create policy messages_insert_auth on public.messages
  for insert to authenticated with check (sender_id = auth.uid());
-- 删除规则：本人可删自己；超管可删所有人；管理员只能删普通用户，不能删超管
create policy messages_delete_scoped on public.messages
  for delete to authenticated
  using (
    sender_id = auth.uid()
    or public.is_super()
    or (
      public.is_admin()
      and not exists (
        select 1 from public.profiles p
        where p.id = sender_id and p.role = 'super'
      )
    )
  );

grant select, insert, delete on public.messages to authenticated;

-- 插入后只保留最新 10 条，超出的最旧消息自动删除
create or replace function public.fh_trim_messages()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.messages
  where id not in (
    select id from public.messages order by created_at desc, id desc limit 10
  );
  return null;
end;
$$;

drop trigger if exists trim_messages on public.messages;
create trigger trim_messages
after insert on public.messages
for each row execute function public.fh_trim_messages();

-- 日志自动淘汰：每次新日志写入后，删除超过 30 分钟的旧日志（security definer，绕过 RLS 做清理，不依赖前端页面开着）
create or replace function public.fh_trim_logs()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.logs where created_at < now() - interval '30 minutes';
  return null;
end
$$;

drop trigger if exists trim_logs on public.logs;
create trigger trim_logs
after insert on public.logs
for each row execute function public.fh_trim_logs();

-- 加入 Realtime 发布（其他客户端的新消息实时推送到聊天窗；新日志实时推送到运行日志面板）
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.logs;

-- ============================================================
-- 验收查询：
--   select display_name, email, role from public.profiles order by created_at;
--   select count(*) from public.files where is_public;
--   select tablename, policyname from pg_policies where schemaname='public' order by tablename;
-- ============================================================
