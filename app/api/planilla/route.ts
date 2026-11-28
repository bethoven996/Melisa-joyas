import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { secretoValido } from "@/lib/secreto";
import { hojaConocida, normalizarFila } from "@/lib/mapeo-planilla.mjs";

// La llama el Apps Script de la planilla cada vez que ella edita algo.
// Body: { hojas: [{ hoja: "AROS PLATA", margen: 1, filas: [{codigo, descripcion, ...}] }], completa?: boolean }

type HojaEntrante = { hoja: string; margen?: number; filas: Record<string, unknown>[] };

export async function POST(req: Request) {
  if (!secretoValido(req.headers.get("x-tienda-secreto"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: { hojas?: HojaEntrante[]; completa?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const sb = supabaseAdmin();
  const resultado: Record<string, unknown> = {};

  for (const h of body.hojas ?? []) {
    const conf = hojaConocida(h.hoja);
    if (!conf) {
      resultado[h.hoja] = "pestaña ignorada (no es de productos)";
      continue;
    }
    const filas = (h.filas ?? [])
      .slice(0, 2000)
      .map((f) => normalizarFila(f, conf, h.margen ?? 1))
      .filter((f) => f !== null);

    const { data, error } = await sb.rpc("aplicar_planilla", {
      p_categoria: conf.categoria,
      p_filas: filas,
      p_completa: Boolean(body.completa),
    });
    resultado[h.hoja] = error ? { error: error.message } : data;
  }

  // La tienda se actualiza al instante
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true, resultado });
}
