import { NextResponse } from "next/server";
import { hayBaseDeDatos } from "@/lib/supabase/config";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Guarda como "pendiente" el pedido que el cliente manda por WhatsApp desde la tienda.
// Los precios se recalculan acá con los de la base: no se confía en lo que manda el navegador.

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// Códigos como "AR 001" o "PU 098": letras, números, espacio, punto y guión
const CODIGO = /^[\p{L}\d .\-]{1,30}$/u;
// Freno anti-spam: si entran más pedidos que esto en 10 minutos, se rechazan por un rato
const MAX_PEDIDOS_10_MIN = 20;

export async function POST(req: Request) {
  if (!hayBaseDeDatos || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return new NextResponse(null, { status: 204 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  // Campo trampa: los bots lo completan, las personas no lo ven
  if (texto(body.web, 10)) return new NextResponse(null, { status: 204 });

  const crudos = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  const pedidos = crudos
    .map((i) => ({
      codigo: texto((i as Record<string, unknown>)?.codigo, 30),
      cantidad: Math.floor(Number((i as Record<string, unknown>)?.cantidad)),
    }))
    .filter((i) => CODIGO.test(i.codigo) && i.cantidad > 0 && i.cantidad <= 99);

  if (pedidos.length === 0) return NextResponse.json({ error: "Pedido vacío" }, { status: 400 });

  const sb = supabaseAdmin();

  const hace10min = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count: recientes } = await sb
    .from("pedidos")
    .select("id", { count: "exact", head: true })
    .gte("fecha", hace10min);
  if ((recientes ?? 0) >= MAX_PEDIDOS_10_MIN) {
    return NextResponse.json({ error: "Demasiados pedidos seguidos. Probá en unos minutos." }, { status: 429 });
  }

  const { data: productos, error } = await sb
    .from("productos")
    .select("id, codigo, nombre, precio, precio_oferta")
    .in("codigo", pedidos.map((i) => i.codigo))
    .eq("activo", true);
  if (error) return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });

  // Precio que se cobra: el de oferta si es menor al normal
  const cobrar = (p: { precio: number; precio_oferta: number | null }) =>
    p.precio_oferta !== null && Number(p.precio_oferta) < Number(p.precio) ? Number(p.precio_oferta) : Number(p.precio);

  const items = pedidos.flatMap((i) => {
    const p = productos.find((x) => x.codigo === i.codigo);
    return p ? [{ producto_id: p.id, codigo: p.codigo, nombre: p.nombre, cantidad: i.cantidad, precio: cobrar(p) }] : [];
  });
  if (items.length === 0) return NextResponse.json({ error: "Productos inexistentes" }, { status: 400 });

  // Link privado para que el cliente suba el comprobante (lo genera el navegador)
  const token = texto(body.token, 36);
  const tokenValido = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);

  const { error: e2 } = await sb.from("pedidos").insert({
    token: tokenValido ? token : null,
    cliente: texto(body.cliente, 80),
    entrega: texto(body.entrega, 60),
    direccion: texto(body.direccion, 200),
    nota: texto(body.nota, 300),
    items,
    total: items.reduce((s, i) => s + i.precio * i.cantidad, 0),
  });
  if (e2) return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });

  return NextResponse.json({ ok: true });
}
