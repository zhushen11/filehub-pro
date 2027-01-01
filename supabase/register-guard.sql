-- ============================================================
-- 注册防顶替补丁：邮箱 / 昵称查重（anon 可调，仅返回布尔）
-- 执行：Supabase SQL Editor 整段跑一次即可。
-- 作用：同一 QQ 邮箱、同一昵称重复注册时直接拒绝，
--       不允许在注册流程里覆盖已有账号的密码与昵称。
-- ============================================================

-- 邮箱是否已注册（按小写忽略大小写比对）
create or replace function public.fh_email_exists(p_email text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users
    where lower(coalesce(email, '')) = lower(coalesce(p_email, ''))
  );
$$;

-- 昵称是否已被占用
create or replace function public.fh_name_exists(p_name text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where display_name = trim(coalesce(p_name, ''))
  );
$$;

grant execute on function public.fh_email_exists(text) to anon, authenticated;
grant execute on function public.fh_name_exists(text) to anon, authenticated;

-- ============================================================
-- 注册补写失败：清理刚建的半成品号
-- 只能删除「本人、且 10 分钟内刚创建」的账号；老账号删不掉。
-- 场景：验证码验证通过、后端已建号，但写密码/昵称失败时，
--       前端调它把半成品号清掉，避免留下昵称=邮箱前缀、无密码的脏号。
-- ============================================================
create or replace function public.fh_delete_self_fresh()
returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  created timestamptz;
begin
  if uid is null then
    raise exception '未登录';
  end if;
  select created_at into created from auth.users where id = uid;
  if created is null then
    return;
  end if;
  if created < now() - interval '10 minutes' then
    raise exception '该账号已注册，不能自动删除';
  end if;
  delete from auth.users where id = uid;
end;
$$;

grant execute on function public.fh_delete_self_fresh() to authenticated;

-- 验收：应分别返回 true / false 试一下
-- select public.fh_email_exists('1397447619@qq.com');
-- select public.fh_name_exists('123456');
