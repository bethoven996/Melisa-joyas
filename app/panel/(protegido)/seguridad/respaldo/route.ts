import { NextResponse } from "next/server";
import { adminActual, supabaseServidor } from "@/lib/supabase/servidor";
import { diaAR } from "@/lib/panel/formato";

// Copia de seguridad: todas las tablas en un archivo JSON (el plan gratis de Supabase no guarda backups descargables)
const TABLAS = ["productos", "producto_fotos", "pedidos", "ventas", "venta_items", "movimientos_stock"] as const;

export async function GET() {
  if (!(await adminActual())) return new NextResponse("No autorizado", { status: 401 });
  const sb = await supabaseServidor();

  const copia: Record<string, unknown[]> = {};
  for (const tabla of TABLAS) {
    const filas: unknown[] = [];
    // De a 1000 filas (el máximo que devuelve Supabase por consulta)
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await sb.from(tabla).select("*").range(desde, desde + 999);
      if (error) return new NextResponse(`No se pudo leer ${tabla}: ${error.message}`, { status: 500 });
      filas.push(...data);
      if (data.length < 1000) break;
    }
    copia[tabla] = filas;
  }

  const hoy = diaAR(new Date());
  return new NextResponse(JSON.stringify({ fecha: new Date().toISOString(), tablas: copia }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="respaldo-runa-${hoy}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
