-- ═══════════════════════════════════════════════════════════════════════
-- Tienda de joyería — esquema principal
-- Correr en Supabase: SQL Editor → pegar todo → Run.  (o `supabase db push`)
-- ═══════════════════════════════════════════════════════════════════════

-- ───────────── Perfiles: quién es admin ─────────────
create table public.perfiles (
  user_id uuid primary key references auth.users on delete cascade,
  nombre  text,
  rol     text not null default 'admin' check (rol in ('admin'))
);

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and rol = 'admin');
$$;

-- ───────────── Productos ─────────────
create table public.productos (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique,            -- "AR 001": une planilla, web y fotos
  nombre      text not null,
  categoria   text not null,                   -- aros | pulseras | anillos | cadenas | gargantillas | dijes
  tipo        text,
  costo       numeric(12,2) check (costo >= 0),
  precio      numeric(12,2) not null check (precio >= 0),
  stock       int check (stock >= 0),          -- null = sin dato (se muestra disponible)
  nuevo       boolean not null default false,
  destacado   boolean not null default false,
  activo      boolean not null default true,   -- false = no se muestra en la tienda
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index productos_categoria_idx on public.productos (categoria) where activo;

create or replace function public.tocar_actualizado()
returns trigger language plpgsql as $$
begin new.actualizado := now(); return new; end; $$;

create trigger productos_actualizado
  before update on public.productos
  for each row execute function public.tocar_actualizado();

create table public.producto_fotos (
  id          uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos on delete cascade,
  ruta        text not null unique,            -- path dentro del bucket "productos"
  orden       int not null default 0,          -- la de menor orden es la principal
  creado      timestamptz not null default now()
);
create index producto_fotos_producto_idx on public.producto_fotos (producto_id, orden);

-- ───────────── Pedidos (lo que llega desde la tienda por WhatsApp) ─────────────
create table public.pedidos (
  id        uuid primary key default gen_random_uuid(),
  fecha     timestamptz not null default now(),
  cliente   text,
  entrega   text,
  direccion text,
  nota      text,
  items     jsonb not null,                    -- [{producto_id, codigo, nombre, cantidad, precio}]
  total     numeric(12,2) not null,
  estado    text not null default 'pendiente' check (estado in ('pendiente','confirmado','descartado')),
  venta_id  uuid
);
create index pedidos_estado_idx on public.pedidos (estado, fecha desc);

-- ───────────── Ventas ─────────────
create table public.ventas (
  id         uuid primary key default gen_random_uuid(),
  fecha      timestamptz not null default now(),
  canal      text not null check (canal in ('web','instagram','presencial','feria','otro')),
  medio_pago text check (medio_pago in ('efectivo','transferencia','mercadopago','tarjeta','otro')),
  cliente    text,
  descuento  numeric(12,2) not null default 0 check (descuento >= 0),
  total      numeric(12,2) not null check (total >= 0),
  estado     text not null default 'pagada' check (estado in ('pagada','entregada','anulada')),
  pedido_id  uuid references public.pedidos,
  nota       text,
  creado_por uuid default auth.uid()
);
create index ventas_fecha_idx on public.ventas (fecha desc);

alter table public.pedidos
  add constraint pedidos_venta_fk foreign key (venta_id) references public.ventas;

create table public.venta_items (
  id              uuid primary key default gen_random_uuid(),
  venta_id        uuid not null references public.ventas on delete cascade,
  producto_id     uuid references public.productos on delete set null,
  codigo          text not null,               -- copia: si después cambia el producto, la venta no
  nombre          text not null,
  cantidad        int not null check (cantidad > 0),
  precio_unitario numeric(12,2) not null check (precio_unitario >= 0),
  costo_unitario  numeric(12,2)                -- copia: la ganancia histórica no cambia si sube el costo
);
create index venta_items_venta_idx on public.venta_items (venta_id);
create index venta_items_producto_idx on public.venta_items (producto_id);

-- ───────────── Historial de stock ─────────────
create table public.movimientos_stock (
  id          bigserial primary key,
  producto_id uuid not null references public.productos on delete cascade,
  cantidad    int not null,                    -- -2 venta · +2 anulación · ±n ajuste desde planilla
  motivo      text not null check (motivo in ('venta','anulacion','planilla')),
  ref_id      uuid,                            -- venta relacionada
  fecha       timestamptz not null default now(),
  en_planilla boolean not null default false   -- false = falta escribir este stock en la planilla
);
create index movimientos_pendientes_idx on public.movimientos_stock (producto_id) where not en_planilla;
create index movimientos_ref_idx on public.movimientos_stock (ref_id);

-- ═══════════════════════════════════════════════════════════════════════
-- Seguridad (Row Level Security)
--  · La tienda pública (anon) solo lee productos activos y SIN el costo.
--  · Todo lo demás es solo para admin.
--  · El sync de la planilla y los pedidos web usan service_role desde el servidor.
-- ═══════════════════════════════════════════════════════════════════════
alter table public.perfiles          enable row level security;
alter table public.productos         enable row level security;
alter table public.producto_fotos    enable row level security;
alter table public.pedidos           enable row level security;
alter table public.ventas            enable row level security;
alter table public.venta_items       enable row level security;
alter table public.movimientos_stock enable row level security;

-- Supabase da todos los permisos a anon/authenticated por defecto: los recortamos.
revoke all on public.perfiles, public.productos, public.producto_fotos, public.pedidos,
              public.ventas, public.venta_items, public.movimientos_stock
  from anon, authenticated;
revoke all on sequence public.movimientos_stock_id_seq from anon, authenticated;

-- anon: solo estas columnas de productos (el costo queda afuera)
grant select (id, codigo, nombre, categoria, tipo, precio, stock, nuevo, destacado, activo)
  on public.productos to anon;
grant select on public.producto_fotos to anon;

create policy "tienda ve productos activos" on public.productos
  for select to anon using (activo);
create policy "tienda ve fotos de activos" on public.producto_fotos
  for select to anon
  using (exists (select 1 from public.productos p where p.id = producto_id and p.activo));

-- authenticated (ella): todo, siempre que sea admin
grant select on public.perfiles to authenticated;
grant select, update on public.productos to authenticated;
grant select, insert, update, delete on public.producto_fotos to authenticated;
grant select, update on public.pedidos to authenticated;
grant select, update on public.ventas to authenticated;
grant select on public.venta_items, public.movimientos_stock to authenticated;

create policy "ve su perfil" on public.perfiles
  for select to authenticated using (user_id = auth.uid());
create policy "admin productos" on public.productos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin fotos" on public.producto_fotos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin pedidos" on public.pedidos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin ventas" on public.ventas
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin items" on public.venta_items
  for select to authenticated using (public.es_admin());
create policy "admin movimientos" on public.movimientos_stock
  for select to authenticated using (public.es_admin());

-- ═══════════════════════════════════════════════════════════════════════
-- Ventas: se registran y anulan SOLO por estas funciones (todo en una transacción)
-- ═══════════════════════════════════════════════════════════════════════

-- p_items: [{"producto_id": "...", "cantidad": 2, "precio_unitario": 7400}]  (precio opcional: usa el de lista)
create or replace function public.registrar_venta(
  p_items       jsonb,
  p_canal       text,
  p_medio_pago  text    default null,
  p_cliente     text    default null,
  p_descuento   numeric default 0,
  p_nota        text    default null,
  p_pedido_id   uuid    default null
) returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_venta    uuid;
  v_item     jsonb;
  v_prod     productos%rowtype;
  v_cant     int;
  v_precio   numeric;
  v_subtotal numeric := 0;
begin
  if not es_admin() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos';
  end if;

  insert into ventas (canal, medio_pago, cliente, descuento, total, nota, pedido_id)
  values (p_canal, nullif(p_medio_pago, ''), nullif(trim(p_cliente), ''), coalesce(p_descuento, 0), 0,
          nullif(trim(p_nota), ''), p_pedido_id)
  returning id into v_venta;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item->>'cantidad')::int;
    if v_cant is null or v_cant <= 0 then
      raise exception 'Cantidad inválida';
    end if;

    select * into v_prod from productos where id = (v_item->>'producto_id')::uuid for update;
    if not found then
      raise exception 'El producto ya no existe';
    end if;
    if v_prod.stock is not null and v_prod.stock < v_cant then
      raise exception 'Stock insuficiente de % (%): quedan %', v_prod.nombre, v_prod.codigo, v_prod.stock;
    end if;

    v_precio := coalesce((v_item->>'precio_unitario')::numeric, v_prod.precio);
    if v_precio < 0 then
      raise exception 'Precio inválido';
    end if;

    insert into venta_items (venta_id, producto_id, codigo, nombre, cantidad, precio_unitario, costo_unitario)
    values (v_venta, v_prod.id, v_prod.codigo, v_prod.nombre, v_cant, v_precio, v_prod.costo);

    if v_prod.stock is not null then
      update productos set stock = stock - v_cant where id = v_prod.id;
      insert into movimientos_stock (producto_id, cantidad, motivo, ref_id)
      values (v_prod.id, -v_cant, 'venta', v_venta);
    end if;

    v_subtotal := v_subtotal + v_cant * v_precio;
  end loop;

  if coalesce(p_descuento, 0) > v_subtotal then
    raise exception 'El descuento no puede superar el total';
  end if;

  update ventas set total = v_subtotal - coalesce(p_descuento, 0) where id = v_venta;

  if p_pedido_id is not null then
    update pedidos set estado = 'confirmado', venta_id = v_venta
    where id = p_pedido_id and estado = 'pendiente';
  end if;

  return v_venta;
end;
$$;

create or replace function public.anular_venta(p_venta uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_estado text;
  v_mov    record;
begin
  if not es_admin() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  select estado into v_estado from ventas where id = p_venta for update;
  if not found then raise exception 'La venta no existe'; end if;
  if v_estado = 'anulada' then raise exception 'La venta ya estaba anulada'; end if;

  -- Devuelve exactamente lo que esa venta descontó
  for v_mov in
    select producto_id, sum(cantidad) as cantidad
    from movimientos_stock where ref_id = p_venta and motivo = 'venta'
    group by producto_id
  loop
    update productos set stock = coalesce(stock, 0) - v_mov.cantidad where id = v_mov.producto_id;
    insert into movimientos_stock (producto_id, cantidad, motivo, ref_id)
    values (v_mov.producto_id, -v_mov.cantidad, 'anulacion', p_venta);
  end loop;

  update ventas set estado = 'anulada' where id = p_venta;
end;
$$;

revoke execute on function public.registrar_venta(jsonb, text, text, text, numeric, text, uuid) from public, anon;
revoke execute on function public.anular_venta(uuid) from public, anon;
grant execute on function public.registrar_venta(jsonb, text, text, text, numeric, text, uuid) to authenticated;
grant execute on function public.anular_venta(uuid) to authenticated;

-- ═══════════════════════════════════════════════════════════════════════
-- Sincronización con la planilla (solo service_role, desde el servidor)
-- ═══════════════════════════════════════════════════════════════════════

-- Aplica filas de UNA hoja. p_filas: [{codigo, nombre, tipo, costo, precio, stock, nuevo, destacado, publicable}]
-- p_completa = true → la hoja vino entera: lo que no esté, se oculta.
create or replace function public.aplicar_planilla(
  p_categoria text,
  p_filas     jsonb,
  p_completa  boolean default false
) returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  f          jsonb;
  v_prod     productos%rowtype;
  v_stock    int;
  v_pend     boolean;
  v_codigos  text[] := '{}';
  v_nuevos   int := 0;
  v_cambios  int := 0;
  v_ocultos  int := 0;
  v_ignorado int := 0;
begin
  for f in select * from jsonb_array_elements(p_filas) loop
    if coalesce(f->>'codigo', '') = '' then continue; end if;

    if not coalesce((f->>'publicable')::boolean, true) then
      update productos set activo = false where codigo = f->>'codigo' and activo;
      if found then v_ocultos := v_ocultos + 1; end if;
      continue;
    end if;

    v_codigos := array_append(v_codigos, f->>'codigo');
    v_stock := nullif(f->>'stock', '')::numeric::int;

    select * into v_prod from productos where codigo = f->>'codigo' for update;

    if not found then
      insert into productos (codigo, nombre, categoria, tipo, costo, precio, stock, nuevo, destacado)
      values (f->>'codigo', f->>'nombre', p_categoria, f->>'tipo',
              nullif(f->>'costo', '')::numeric, (f->>'precio')::numeric, v_stock,
              coalesce((f->>'nuevo')::boolean, false), coalesce((f->>'destacado')::boolean, false));
      v_nuevos := v_nuevos + 1;
      continue;
    end if;

    -- Si hay ventas que todavía no se escribieron en la planilla, la planilla tiene un stock viejo:
    -- se respeta el de la base y lo corrige el próximo reflejo.
    select exists (select 1 from movimientos_stock where producto_id = v_prod.id and not en_planilla) into v_pend;
    if v_pend then
      v_stock := v_prod.stock;
      v_ignorado := v_ignorado + 1;
    elsif v_prod.stock is distinct from v_stock then
      insert into movimientos_stock (producto_id, cantidad, motivo, en_planilla)
      values (v_prod.id, coalesce(v_stock, 0) - coalesce(v_prod.stock, 0), 'planilla', true);
    end if;

    update productos set
      nombre = f->>'nombre', categoria = p_categoria, tipo = f->>'tipo',
      costo = nullif(f->>'costo', '')::numeric, precio = (f->>'precio')::numeric, stock = v_stock,
      nuevo = coalesce((f->>'nuevo')::boolean, false), destacado = coalesce((f->>'destacado')::boolean, false),
      activo = true
    where id = v_prod.id;
    v_cambios := v_cambios + 1;
  end loop;

  if p_completa then
    update productos set activo = false
    where categoria = p_categoria and activo and not (codigo = any (v_codigos));
    get diagnostics v_ocultos = row_count;
  end if;

  return jsonb_build_object('nuevos', v_nuevos, 'actualizados', v_cambios,
                            'ocultos', v_ocultos, 'stock_respetado', v_ignorado);
end;
$$;

-- Stocks que hay que escribir en la planilla (ventas o anulaciones todavía no reflejadas)
create or replace function public.planilla_pendientes()
returns table (codigo text, categoria text, stock int, hasta_mov bigint)
language sql stable security definer
set search_path = public
as $$
  select p.codigo, p.categoria, p.stock, max(m.id)
  from movimientos_stock m join productos p on p.id = m.producto_id
  where not m.en_planilla
  group by p.codigo, p.categoria, p.stock;
$$;

-- Marca como reflejados los movimientos hasta el id informado (si entró otra venta en el medio, queda pendiente)
create or replace function public.planilla_confirmar(p_items jsonb)
returns int
language plpgsql security definer
set search_path = public
as $$
declare v_total int := 0; v_n int; i jsonb;
begin
  for i in select * from jsonb_array_elements(p_items) loop
    update movimientos_stock m set en_planilla = true
    from productos p
    where p.id = m.producto_id and p.codigo = i->>'codigo'
      and not m.en_planilla and m.id <= (i->>'hasta_mov')::bigint;
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
  end loop;
  return v_total;
end;
$$;

revoke execute on function public.aplicar_planilla(text, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.planilla_pendientes() from public, anon, authenticated;
revoke execute on function public.planilla_confirmar(jsonb) from public, anon, authenticated;
grant execute on function public.aplicar_planilla(text, jsonb, boolean) to service_role;
grant execute on function public.planilla_pendientes() to service_role;
grant execute on function public.planilla_confirmar(jsonb) to service_role;

-- Para que el panel muestre cuántos stocks faltan reflejar
create or replace function public.planilla_pendientes_count()
returns int
language sql stable security definer
set search_path = public
as $$
  select case when es_admin()
    then (select count(distinct producto_id)::int from movimientos_stock where not en_planilla)
    else 0 end;
$$;
revoke execute on function public.planilla_pendientes_count() from public, anon;
grant execute on function public.planilla_pendientes_count() to authenticated;
