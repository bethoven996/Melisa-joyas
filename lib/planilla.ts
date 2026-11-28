import "server-only";
import { supabaseAdmin } from "./supabase/admin";

type Pendiente = { codigo: string; categoria: string; stock: number | null; hasta_mov: number };

/**
 * Escribe en la planilla el stock de los productos que cambiaron por ventas o anulaciones.
 * Si la planilla no responde, quedan pendientes y se reintenta en la próxima venta o con "Sincronizar".
 */
export async function reflejarStockEnPlanilla(): Promise<{ reflejados: number; pendientes: number; error?: string }> {
  const sb = supabaseAdmin();
  const { data, error } = await sb.rpc("planilla_pendientes");
  if (error) return { reflejados: 0, pendientes: 0, error: error.message };

  const pendientes = (data ?? []) as Pendiente[];
  if (pendientes.length === 0) return { reflejados: 0, pendientes: 0 };

  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return { reflejados: 0, pendientes: pendientes.length, error: "Planilla todavía no conectada" };

  try {
    // Apps Script responde con una redirección: fetch la sigue sola
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        secreto: process.env.PLANILLA_SECRETO,
        accion: "stock",
        items: pendientes.map((p) => ({ codigo: p.codigo, stock: p.stock })),
      }),
      signal: AbortSignal.timeout(20000),
    });
    const r = (await res.json()) as { ok?: boolean; actualizados?: string[]; error?: string };
    if (!r.ok) throw new Error(r.error ?? `La planilla respondió ${res.status}`);

    const hechos = new Set(r.actualizados ?? []);
    const confirmar = pendientes.filter((p) => hechos.has(p.codigo));
    if (confirmar.length) {
      await sb.rpc("planilla_confirmar", {
        p_items: confirmar.map((p) => ({ codigo: p.codigo, hasta_mov: p.hasta_mov })),
      });
    }
    return { reflejados: confirmar.length, pendientes: pendientes.length - confirmar.length };
  } catch (e) {
    return { reflejados: 0, pendientes: pendientes.length, error: (e as Error).message };
  }
}

/** Le pide al Apps Script que mande la planilla entera (para "Sincronizar todo"). */
export async function pedirSyncCompleto(): Promise<{ ok: boolean; error?: string }> {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return { ok: false, error: "Planilla todavía no conectada" };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ secreto: process.env.PLANILLA_SECRETO, accion: "sincronizar" }),
      signal: AbortSignal.timeout(60000),
    });
    const r = (await res.json()) as { ok?: boolean; error?: string };
    return r.ok ? { ok: true } : { ok: false, error: r.error ?? "Error en la planilla" };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
