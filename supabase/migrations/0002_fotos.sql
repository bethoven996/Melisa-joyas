-- ═══════════════════════════════════════════════════════════════════════
-- Fotos de productos: bucket público de lectura, solo admin sube/borra
-- ═══════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "admin sube fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'productos' and public.es_admin());

create policy "admin modifica fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'productos' and public.es_admin());

create policy "admin borra fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'productos' and public.es_admin());
