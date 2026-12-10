import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const M = fileURLToPath(new URL("../migrations/", import.meta.url));
const db = new PGlite();
let ok = 0, fail = 0;
const check = (cond, msg) => { cond ? ok++ : fail++; console.log(cond ? "  ✔" : "  ✘", msg); };
const q = async (sql, p) => (await db.query(sql, p)).rows;
const err = async (sql, p) => { try { await db.query(sql, p); return null; } catch (e) { return e.message; } };

// ── Stub mínimo de Supabase: roles, auth.uid(), storage ──
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.jwt() to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
`);
await db.exec(fs.readFileSync(M + "0001_esquema.sql", "utf8"));
await db.exec(fs.readFileSync(M + "0002_fotos.sql", "utf8"));
await db.exec(fs.readFileSync(M + "0003_ofertas.sql", "utf8"));
await db.exec(fs.readFileSync(M + "0004_pedidos_comprobantes.sql", "utf8"));
await db.exec(fs.readFileSync(M + "0005_seguridad.sql", "utf8"));
await db.exec(`grant all on all tables in schema public to service_role;
  grant all on all sequences in schema public to service_role; alter role service_role bypassrls;`);
console.log("Migraciones aplicadas");

const ADMIN = "11111111-1111-1111-1111-111111111111";
const OTRO = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${ADMIN}','ella@x.com'), ('${OTRO}','otro@x.com');
               insert into perfiles (user_id, rol) values ('${ADMIN}','admin');`);

const como = async (rol, sub) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
  if (rol !== "postgres") await db.exec(`set role ${rol};`);
};

// ── 1. Sync desde planilla (service_role) ──
console.log("\n1. Planilla → base");
await como("service_role");
let r = await q(`select aplicar_planilla('aros', $1::jsonb) as r`, [JSON.stringify([
  { codigo: "AR 001", nombre: "Aros Tenzadas", tipo: "Argollitas", costo: 3700, precio: 7400, stock: 2, publicable: true },
  { codigo: "AR 002", nombre: "Aros Florcitas", tipo: "Argollitas", costo: 3700, precio: 7400, stock: 1, publicable: true, nuevo: true },
  { codigo: "AR 003", nombre: "Aros Hojas", tipo: "Argollitas", costo: 3700, precio: 7400, stock: null, publicable: true },
  { codigo: "AR 009", nombre: "Bla", publicable: false },
])]);
check(r[0].r.nuevos === 3, `crea 3 productos (${JSON.stringify(r[0].r)})`);
check((await q(`select count(*)::int c from productos where codigo='AR 009'`))[0].c === 0, "no publica la fila de prueba");

// ── 2. Permisos de la tienda pública ──
console.log("\n2. Tienda pública (anon)");
await como("anon");
check((await err(`select costo from productos`))?.includes("permission denied"), "anon NO puede ver el costo");
const pub = await q(`select codigo, precio from productos order by codigo`);
check(pub.length === 3, `anon ve los productos activos (${pub.length})`);
check((await err(`select * from ventas`))?.includes("permission denied"), "anon NO ve ventas");
check((await err(`select registrar_venta('[]'::jsonb,'web')`))?.includes("permission denied"), "anon NO puede registrar ventas");
check((await err(`select aplicar_planilla('aros','[]'::jsonb)`))?.includes("permission denied"), "anon NO puede tocar el sync");

// ── 3. Usuario logueado que no es admin ──
console.log("\n3. Usuario sin rol admin");
await como("authenticated", OTRO);
check((await q(`select * from productos`)).length === 0, "no ve productos por el panel");
check((await err(`select registrar_venta('[{"producto_id":"${ADMIN}","cantidad":1}]'::jsonb,'web')`))?.includes("No autorizado"), "no puede registrar ventas");

// ── 4. Venta del admin ──
console.log("\n4. Venta");
await como("authenticated", ADMIN);
const ids = Object.fromEntries((await q(`select codigo, id from productos`)).map((x) => [x.codigo, x.id]));
check(Object.keys(ids).length === 3, "admin ve todos los productos (con costo)");
const venta = (await q(`select registrar_venta($1::jsonb, 'instagram', 'transferencia', 'Lucía', 400) as id`, [JSON.stringify([
  { producto_id: ids["AR 001"], cantidad: 2 },
  { producto_id: ids["AR 003"], cantidad: 1 },
])]))[0].id;
let s = Object.fromEntries((await q(`select codigo, stock from productos`)).map((x) => [x.codigo, x.stock]));
check(s["AR 001"] === 0, `descuenta stock AR 001 (2 → ${s["AR 001"]})`);
check(s["AR 003"] === null, "stock sin dato no se toca");
const v = (await q(`select total::int, creado_por from ventas where id=$1`, [venta]))[0];
check(v.total === 22200 - 400, `total con descuento = ${v.total}`);
check(v.creado_por === ADMIN, "guarda quién la cargó");
const it = await q(`select costo_unitario::int c from venta_items where venta_id=$1`, [venta]);
check(it.every((i) => i.c === 3700), "copia el costo al item (ganancia histórica)");
check((await err(`select registrar_venta($1::jsonb, 'web')`, [JSON.stringify([{ producto_id: ids["AR 001"], cantidad: 1 }])]))?.includes("Stock insuficiente"), "bloquea vender sin stock");
check((await q(`select count(*)::int c from ventas`))[0].c === 1, "la venta fallida no deja rastros (transacción)");
check((await err(`select registrar_venta($1::jsonb, 'whatsapp')`, [JSON.stringify([{ producto_id: ids["AR 002"], cantidad: 1 }])])) !== null, "rechaza un canal inválido");
check((await q(`select planilla_pendientes_count() c`))[0].c === 1, "panel ve 1 stock pendiente de reflejar");

// ── 5. La planilla trae stock viejo mientras hay pendientes ──
console.log("\n5. Conflicto planilla vs venta pendiente");
await como("service_role");
r = await q(`select aplicar_planilla('aros', $1::jsonb) r`, [JSON.stringify([
  { codigo: "AR 001", nombre: "Aros Tenzadas", tipo: "Argollitas", costo: 3700, precio: 8000, stock: 2, publicable: true },
])]);
s = (await q(`select stock, precio::int from productos where codigo='AR 001'`))[0];
check(s.stock === 0 && s.precio === 8000, `actualiza el precio pero respeta el stock de la venta (stock ${s.stock}, precio ${s.precio})`);

// ── 6. Reflejo en planilla ──
console.log("\n6. Base → planilla");
const pend = await q(`select * from planilla_pendientes()`);
check(pend.length === 1 && pend[0].codigo === "AR 001" && pend[0].stock === 0, `pendiente: ${JSON.stringify(pend)}`);
await q(`select planilla_confirmar($1::jsonb)`, [JSON.stringify(pend.map((p) => ({ codigo: p.codigo, hasta_mov: p.hasta_mov })))]);
check((await q(`select * from planilla_pendientes()`)).length === 0, "confirmado: no queda nada pendiente");
r = await q(`select aplicar_planilla('aros', $1::jsonb) r`, [JSON.stringify([
  { codigo: "AR 001", nombre: "Aros Tenzadas", tipo: "Argollitas", costo: 3700, precio: 8000, stock: 5, publicable: true },
])]);
check((await q(`select stock from productos where codigo='AR 001'`))[0].stock === 5, "sin pendientes, el stock de la planilla manda (conteo físico)");

// ── 7. Anular ──
console.log("\n7. Anulación");
await como("authenticated", ADMIN);
await q(`select anular_venta($1)`, [venta]);
s = (await q(`select stock from productos where codigo='AR 001'`))[0];
check(s.stock === 7, `devuelve el stock (5 + 2 = ${s.stock})`);
check((await q(`select estado from ventas where id=$1`, [venta]))[0].estado === "anulada", "queda anulada");
check((await err(`select anular_venta($1)`, [venta]))?.includes("ya estaba anulada"), "no se puede anular dos veces");

// ── 8. Hoja completa: lo que falta se oculta ──
console.log("\n8. Sync completo");
await como("service_role");
r = await q(`select aplicar_planilla('aros', $1::jsonb, true) r`, [JSON.stringify([
  { codigo: "AR 001", nombre: "Aros Tenzadas", tipo: "Argollitas", costo: 3700, precio: 8000, stock: 7, publicable: true },
])]);
check(r[0].r.ocultos === 2, `oculta los que ya no están en la hoja (${JSON.stringify(r[0].r)})`);
await como("anon");
check((await q(`select codigo from productos`)).length === 1, "la tienda ya no los muestra");

// ── 9. Pedido web → venta ──
console.log("\n9. Pedido → venta");
await como("postgres");
const ped = (await q(`insert into pedidos (cliente, items, total) values ('Ana', '[]', 8000) returning id`))[0].id;
await como("authenticated", ADMIN);
await q(`select registrar_venta($1::jsonb, 'web', null, 'Ana', 0, null, $2)`, [JSON.stringify([{ producto_id: ids["AR 001"], cantidad: 1 }]), ped]);
check((await q(`select estado from pedidos where id=$1`, [ped]))[0].estado === "confirmado", "el pedido queda confirmado y vinculado");


// ── 10. Ofertas ──
console.log("\n10. Ofertas");
await como("service_role");
await q(`select aplicar_planilla('pulseras', $1::jsonb)`, [JSON.stringify([
  { codigo: "PU 001", nombre: "Pulsera Cadena", tipo: "Acero", costo: 3000, precio: 6000, precio_oferta: 4500, stock: 5, publicable: true },
])]);
await como("anon");
const of = (await q(`select precio::int, precio_oferta::int from productos where codigo='PU 001'`))[0];
check(of.precio === 6000 && of.precio_oferta === 4500, `la tienda ve precio y oferta (${JSON.stringify(of)})`);
await como("authenticated", ADMIN);
const idPu = (await q(`select id from productos where codigo='PU 001'`))[0].id;
const vOf = (await q(`select registrar_venta($1::jsonb, 'presencial') id`, [JSON.stringify([{ producto_id: idPu, cantidad: 2 }])]))[0].id;
check((await q(`select total::int t from ventas where id=$1`, [vOf]))[0].t === 9000, "la venta cobra el precio de oferta (2 × 4.500)");
await como("service_role");
await q(`select aplicar_planilla('pulseras', $1::jsonb)`, [JSON.stringify([
  { codigo: "PU 001", nombre: "Pulsera Cadena", tipo: "Acero", costo: 3000, precio: 6000, precio_oferta: null, stock: 3, publicable: true },
])]);
check((await q(`select precio_oferta from productos where codigo='PU 001'`))[0].precio_oferta === null, "si se borra la oferta en la planilla, vuelve el precio normal");

// ── 11. Pedidos: entregado, comprobante y eliminar ──
console.log("\n11. Pedidos: entregado / comprobante / eliminar");
await como("authenticated", ADMIN);
await q(`update pedidos set entregado = true, entregado_en = now() where id=$1`, [ped]);
check((await q(`select entregado from pedidos where id=$1`, [ped]))[0].entregado === true, "ella puede marcar un pedido como entregado");
await como("anon");
check((await err(`select * from pedidos`))?.includes("permission denied"), "anon NO ve los pedidos");
await como("authenticated", OTRO);
await q(`delete from pedidos where id=$1`, [ped]);
await como("postgres");
check((await q(`select count(*)::int c from pedidos where id=$1`, [ped]))[0].c === 1, "otra cuenta NO puede borrar pedidos");
await como("authenticated", ADMIN);
const vPed = (await q(`select venta_id from pedidos where id=$1`, [ped]))[0].venta_id;
check(!(await err(`delete from pedidos where id=$1`, [ped])), "ella puede eliminar un pedido con venta registrada");
await como("postgres");
const vQueda = (await q(`select pedido_id from ventas where id=$1`, [vPed]))[0];
check(vQueda && vQueda.pedido_id === null, "la venta queda (solo pierde el vínculo al pedido)");
const tk = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
await q(`insert into pedidos (cliente, items, total, token) values ('Bea', '[]', 100, $1)`, [tk]);
check(!!(await err(`insert into pedidos (cliente, items, total, token) values ('Ceci', '[]', 100, $1)`, [tk])), "el link (token) es único por pedido");

// ── 12. Verificación en dos pasos ──
console.log("\n12. 2FA");
const verPedidos = async () => (await q(`select count(*)::int c from pedidos`))[0].c;
await como("authenticated", ADMIN);
check(await verPedidos() > 0, "sin 2FA activada, la contraseña sola alcanza");
await como("postgres");
await q(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [ADMIN]);
await como("authenticated", ADMIN);
check(await verPedidos() === 0, "con 2FA activada, una sesión sin el código (aal1) NO ve nada");
check(!!(await err(`select registrar_venta($1::jsonb, 'presencial')`, [JSON.stringify([{ producto_id: idPu, cantidad: 1 }])])), "con 2FA y sin el código, NO puede registrar ventas");
await db.exec(`select set_config('request.jwt.claims', '{"aal":"aal2"}', false);`);
check(await verPedidos() > 0, "con 2FA y el código ingresado (aal2) ve todo");
await db.exec(`reset role; select set_config('request.jwt.claims', '', false);`);

console.log(`\n${ok} ok, ${fail} fallas`);
process.exit(fail ? 1 : 0);
