-- FileHub Pro · 精简版升级脚本（手机粘贴用，逻辑与 upgrade-auth-rls.sql 完全一致）
-- 用法：Supabase → SQL Editor → New query → 全选粘贴 → Run
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text,
  phone        text,
  display_name text,
  role         text not null default 'user' check (role in ('super', 'admin', 'user')),
  created_at   timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);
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
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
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
insert into public.profiles (id, email, phone, display_name, role)
select u.id, u.email, u.phone,
       left(coalesce(nullif(u.raw_user_meta_data ->> 'user_name', ''), split_part(coalesce(u.email, ''), '@', 1)), 20),
       'user'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
order by u.created_at;
update public.profiles set role = 'super'
where id = (select id from public.profiles order by created_at limit 1)
  and not exists (select 1 from public.profiles where role = 'super');
alter table public.profiles enable row level security;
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
alter table public.files add column if not exists is_public boolean not null default false;
do $$
declare
  ids jsonb;
begin
  select value into ids from public.settings where key = 'featured_files' limit 1;
  if ids is not null and jsonb_typeof(ids) = 'array' then
    update public.files
       set is_public = true
     where id in (select jsonb_array_elements_text(ids));
  end if;
end $$;
alter table public.files enable row level security;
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
alter table public.settings enable row level security;
drop policy if exists settings_read_public on public.settings;
drop policy if exists settings_write_admin on public.settings;
create policy settings_read_public on public.settings
  for select to anon, authenticated
  using (key in ('global_bg', 'nav_links', 'featured_files'));
create policy settings_write_admin on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
alter table public.logs enable row level security;
drop policy if exists logs_read_auth  on public.logs;
drop policy if exists logs_write_auth on public.logs;
create policy logs_read_auth on public.logs
  for select to authenticated using (true);
create policy logs_write_auth on public.logs
  for insert to authenticated with check (true);
/* 前端每 30 分钟自动清理旧日志（logService.purgeIfAllowed），需要删除权限 */
drop policy if exists logs_delete_admin on public.logs;
create policy logs_delete_admin on public.logs
  for delete to authenticated using (public.is_admin());
alter table public.presence enable row level security;
drop policy if exists presence_auth_all on public.presence;
create policy presence_auth_all on public.presence
  for all to authenticated using (true) with check (true);
alter table public.users enable row level security;
drop policy if exists "files_deny_anon"   on storage.objects;
drop policy if exists "files_read_public" on storage.objects;
drop policy if exists "files_auth_write"  on storage.objects;
drop policy if exists "files_auth_delete" on storage.objects;
drop policy if exists "files_auth_update" on storage.objects;
create policy "files_auth_read" on storage.objects
  for select to authenticated using (bucket_id = 'files');
create policy "files_auth_write" on storage.objects
  for insert to authenticated with check (bucket_id = 'files');
create policy "files_auth_update" on storage.objects
  for update to authenticated using (bucket_id = 'files');
create policy "files_auth_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'files' and public.is_admin());
drop function if exists public.fh_admin_create_user(text, text);
create or replace function public.fh_admin_create_user(p_name text, p_password text, p_email text default null)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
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
language plpgsql
security definer
set search_path = public, extensions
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
language plpgsql
security definer
set search_path = public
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
  delete from auth.users where id = p_uid;   -- profiles 通过 on delete cascade 一起清
end;
$$;
revoke all on function public.fh_admin_create_user(text, text, text) from anon, public;
revoke all on function public.fh_admin_set_password(uuid, text)  from anon, public;
revoke all on function public.fh_admin_delete_user(uuid)         from anon, public;
grant execute on function public.fh_admin_create_user(text, text, text) to authenticated;
grant execute on function public.fh_admin_set_password(uuid, text)  to authenticated;
grant execute on function public.fh_admin_delete_user(uuid)         to authenticated;
do $$
declare
  uid  uuid := gen_random_uuid();
  mail text := '123456@acct.filehub.app';
begin
  if to_regclass('public.users') is not null
     and exists (select 1 from public.users where username = '123456')
     and not exists (select 1 from auth.users where email = mail) then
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
    raise notice '已重建超管账号 123456，密码 123456';
  end if;
end $$;
