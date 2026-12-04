-- ═══════════════════════════════════════════════════════════════════════
-- Ofertas: columna "Precio oferta" de la planilla
-- Correr en el SQL Editor DESPUÉS de 0001 y 0002 (no borra nada).
-- ═══════════════════════════════════════════════════════════════════════

alter table public.productos
  add column if not exists precio_oferta numeric(12,2) check (precio_oferta >= 0);

-- La tienda pública puede ver el precio de oferta
grant select (precio_oferta) on public.productos to anon;

-- Las ventas cobran el precio de oferta por defecto
-- p_items: [{"producto_id": "...", "cantidad": 2, "precio_unitario": 7400}]  (precio opcional: usa el de oferta si hay, si no el de lista)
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

    v_precio := coalesce(
      (v_item->>'precio_unitario')::numeric,
      case when v_prod.precio_oferta is not null and v_prod.precio_oferta < v_prod.precio
           then v_prod.precio_oferta else v_prod.precio end);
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

-- El sync de la planilla guarda el precio de oferta
-- Aplica filas de UNA hoja. p_filas: [{codigo, nombre, tipo, costo, precio, precio_oferta, stock, nuevo, destacado, publicable}]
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
      insert into productos (codigo, nombre, categoria, tipo, costo, precio, precio_oferta, stock, nuevo, destacado)
      values (f->>'codigo', f->>'nombre', p_categoria, f->>'tipo',
              nullif(f->>'costo', '')::numeric, (f->>'precio')::numeric, nullif(f->>'precio_oferta', '')::numeric, v_stock,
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
      costo = nullif(f->>'costo', '')::numeric, precio = (f->>'precio')::numeric,
      precio_oferta = nullif(f->>'precio_oferta', '')::numeric, stock = v_stock,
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
