-- ============================================================
-- FileHub Pro 迁移：profiles 凭据列（供本人邮箱验证后查看原密码）
-- 在 Supabase SQL Editor 整段执行即可，可重复执行。
-- ============================================================

-- 1) 新增凭据列（存本站密码，仅本人可读）
alter table public.profiles add column if not exists password_plain text;

-- 2) 本人 update 凭据列所需的列级授权
grant update (role, display_name, email, phone, password_plain) on public.profiles to authenticated;

-- 3) 超管 123456 补录可查看密码（密码即登录密码 123456；按需保留）
update public.profiles set password_plain = '123456'
where display_name = '123456' and password_plain is null;

-- 备注：老账号（555 / 333 等）若要在此查看密码，需先把其密码补录到 password_plain：
--   update public.profiles set password_plain = '<密码>' where display_name = '<账号名>';
-- 老账号为内部邮箱、收不到验证码；要走邮箱验证查看，需先绑定真实 QQ 邮箱。
