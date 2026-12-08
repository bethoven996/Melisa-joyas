-- ═══════════════════════════════════════════════════════════════════════
-- Pedidos: marcar como entregado, eliminar y comprobante de transferencia
-- ═══════════════════════════════════════════════════════════════════════

alter table public.pedidos
  add column if not exists entregado      boolean not null default false,
  add column if not exists entregado_en   timestamptz,
  add column if not exists token          uuid unique,       -- link privado del cliente para subir el comprobante
  add column if not exists comprobante    text,              -- ruta del archivo en el bucket "comprobantes"
  add column if not exists comprobante_en timestamptz;

-- Si se elimina un pedido, la venta registrada queda (solo pierde el vínculo)
alter table public.ventas drop constraint if exists ventas_pedido_id_fkey;
alter table public.ventas
  add constraint ventas_pedido_id_fkey foreign key (pedido_id) references public.pedidos on delete set null;

-- Ella (admin) ahora también puede borrar pedidos (la política "admin pedidos" ya lo permite)
grant delete on public.pedidos to authenticated;

-- Bucket PRIVADO: solo el panel ve los comprobantes (el cliente sube desde el servidor)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

create policy "admin ve comprobantes" on storage.objects
  for select to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin());

create policy "admin borra comprobantes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin());
