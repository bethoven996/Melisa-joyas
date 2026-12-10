-- ═══════════════════════════════════════════════════════════════════════
-- Verificación en dos pasos (2FA): si la cuenta admin tiene 2FA activada,
-- la base solo le da permisos cuando la sesión pasó el código (nivel aal2).
-- Aunque alguien robe la contraseña, sin el código del celular no ve ni cambia nada.
-- ═══════════════════════════════════════════════════════════════════════
create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and rol = 'admin')
     and (
       coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = auth.uid() and f.status = 'verified'
       )
     );
$$;
