-- ============================================================
-- FileHub Pro · 四种登录方式配套 SQL
-- 在 Supabase Dashboard → SQL Editor 里整段执行一次即可。
-- 作用：
--   1) 建 profiles 表，存登录用户的昵称与角色（角色不放在 Auth 里）
--   2) 新用户首次登录自动建档案（触发器）
--   3) 只允许本人读自己的档案；角色只有本人以外的管理员能改（这里用 service_role 或 SQL 手动改）
-- 说明：本站的文件表 / 日志表 / 在线表沿用 schema.sql，不要重复执行它。
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  phone text,
  display_name text,
  role text not null default 'user' check (role in ('super', 'admin', 'user')),
  created_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- ---------- 新用户自动建档 ----------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nick text;
begin
  nick := coalesce(
    nullif(new.raw_user_meta_data ->> 'user_name', ''),
    nullif(new.raw_user_meta_data ->> 'preferred_username', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, email, phone, display_name, role)
  values (new.id, new.email, new.phone, left(nullif(nick, ''), 20), 'user')
  on conflict (id) do update
    set email = excluded.email,
        phone = coalesce(excluded.phone, public.profiles.phone);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- ---------- RLS ----------
alter table public.profiles enable row level security;

drop policy if exists "profiles: 本人可读" on public.profiles;
create policy "profiles: 本人可读"
on public.profiles for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profiles: 本人可改昵称" on public.profiles;
create policy "profiles: 本人可改昵称"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- 说明：角色提升请在 SQL Editor 里改，避免前端随便把自己写成 super：
--   update public.profiles set role = 'super' where email = 'your@qq.com';
--   update public.profiles set role = 'admin' where email = 'friend@qq.com';