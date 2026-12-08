"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminActual, supabaseServidor } from "@/lib/supabase/servidor";
import { BUCKET_COMPROBANTES, BUCKET_FOTOS } from "@/lib/supabase/config";
import { pedirSyncCompleto, reflejarStockEnPlanilla } from "@/lib/planilla";

type Resultado = { ok: true; aviso?: string; id?: string } | { ok: false; error: string };

async function exigirAdmin() {
  const admin = await adminActual();
  if (!admin) throw new Error("No autorizado");
  return admin;
}

const avisoPlanilla = (r: Awaited<ReturnType<typeof reflejarStockEnPlanilla>>) =>
  r.pendientes > 0 ? `El stock se actualizará en la planilla más tarde (${r.error ?? "sin respuesta"}).` : undefined;

/** Errores de Postgres → mensaje entendible */
const mensaje = (e: { message: string }) => e.message.replace(/^.*?ERROR:\s*/, "");

// ───────────── Ventas ─────────────
export type ItemVenta = { producto_id: string; cantidad: number; precio_unitario?: number };

export async function registrarVenta(datos: {
  items: ItemVenta[];
  canal: string;
  medio_pago?: string;
  cliente?: string;
  descuento?: number;
  nota?: string;
  pedido_id?: string;
}): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data, error } = await sb.rpc("registrar_venta", {
    p_items: datos.items,
    p_canal: datos.canal,
    p_medio_pago: datos.medio_pago || null,
    p_cliente: datos.cliente || null,
    p_descuento: datos.descuento || 0,
    p_nota: datos.nota || null,
    p_pedido_id: datos.pedido_id || null,
  });
  if (error) return { ok: false, error: mensaje(error) };

  const r = await reflejarStockEnPlanilla();
  revalidatePath("/", "layout"); // la tienda muestra el stock nuevo
  return { ok: true, id: data as string, aviso: avisoPlanilla(r) };
}

export async function anularVenta(id: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { error } = await sb.rpc("anular_venta", { p_venta: id });
  if (error) return { ok: false, error: mensaje(error) };
  const r = await reflejarStockEnPlanilla();
  revalidatePath("/", "layout");
  return { ok: true, aviso: avisoPlanilla(r) };
}

export async function marcarEntregada(id: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { error } = await sb.from("ventas").update({ estado: "entregada" }).eq("id", id).eq("estado", "pagada");
  if (error) return { ok: false, error: mensaje(error) };
  revalidatePath("/panel", "layout");
  return { ok: true };
}

// ───────────── Pedidos ─────────────
export async function descartarPedido(id: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { error } = await sb.from("pedidos").update({ estado: "descartado" }).eq("id", id).eq("estado", "pendiente");
  if (error) return { ok: false, error: mensaje(error) };
  revalidatePath("/panel", "layout");
  return { ok: true };
}

export async function marcarEntregado(id: string, entregado: boolean): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data, error } = await sb
    .from("pedidos")
    .update({ entregado, entregado_en: entregado ? new Date().toISOString() : null })
    .eq("id", id)
    .select("venta_id")
    .single();
  if (error) return { ok: false, error: mensaje(error) };
  // Si ya tenía venta registrada, la venta también pasa a "entregada"
  if (entregado && data?.venta_id) {
    await sb.from("ventas").update({ estado: "entregada" }).eq("id", data.venta_id).eq("estado", "pagada");
  }
  revalidatePath("/panel", "layout");
  return { ok: true };
}

/** Borra el pedido y su comprobante. Si tenía venta registrada, la venta queda. */
export async function eliminarPedido(id: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data: ped } = await sb.from("pedidos").select("comprobante").eq("id", id).single();
  if (ped?.comprobante) await sb.storage.from(BUCKET_COMPROBANTES).remove([ped.comprobante]);
  const { error } = await sb.from("pedidos").delete().eq("id", id);
  if (error) return { ok: false, error: mensaje(error) };
  revalidatePath("/panel", "layout");
  return { ok: true };
}

// ───────────── Planilla ─────────────
export async function sincronizarPlanilla(): Promise<Resultado> {
  await exigirAdmin();
  const r1 = await reflejarStockEnPlanilla();
  const r2 = await pedirSyncCompleto();
  revalidatePath("/", "layout");
  if (!r2.ok) return { ok: false, error: r2.error ?? "No se pudo sincronizar" };
  return { ok: true, aviso: avisoPlanilla(r1) };
}

// ───────────── Fotos ─────────────
export async function guardarFoto(productoId: string, ruta: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data: ultima } = await sb
    .from("producto_fotos")
    .select("orden")
    .eq("producto_id", productoId)
    .order("orden", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await sb.from("producto_fotos").insert({ producto_id: productoId, ruta, orden: (ultima?.orden ?? -1) + 1 });
  if (error) return { ok: false, error: mensaje(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function borrarFoto(fotoId: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data: foto, error } = await sb.from("producto_fotos").delete().eq("id", fotoId).select("ruta").single();
  if (error) return { ok: false, error: mensaje(error) };
  await sb.storage.from(BUCKET_FOTOS).remove([foto.ruta]);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function hacerPrincipal(productoId: string, fotoId: string): Promise<Resultado> {
  await exigirAdmin();
  const sb = await supabaseServidor();
  const { data: fotos, error } = await sb.from("producto_fotos").select("id").eq("producto_id", productoId).order("orden");
  if (error) return { ok: false, error: mensaje(error) };
  const ordenados = [fotoId, ...fotos.map((f) => f.id).filter((id) => id !== fotoId)];
  for (const [i, id] of ordenados.entries()) {
    await sb.from("producto_fotos").update({ orden: i }).eq("id", id);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// ───────────── Sesión ─────────────
export async function cerrarSesion() {
  const sb = await supabaseServidor();
  await sb.auth.signOut();
  redirect("/"); // vuelve a la tienda
}
