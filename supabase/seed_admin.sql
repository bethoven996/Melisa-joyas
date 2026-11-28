-- Darle permisos de admin a la cuenta de ella.
-- 1) Supabase → Authentication → Users → Add user → "Create new user" (email + contraseña, marcá Auto Confirm).
-- 2) Cambiá el email de abajo y corré esto en el SQL Editor.
insert into public.perfiles (user_id, nombre, rol)
select id, 'Admin', 'admin' from auth.users where email = 'CAMBIAR@email.com'
on conflict (user_id) do update set rol = 'admin';
