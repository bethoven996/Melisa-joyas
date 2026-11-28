// Carga el Excel de inventario en Supabase (importación inicial o para probar sin la planilla de Google).
// Usa las mismas reglas que la sincronización con Google Sheets.
//
// Uso:  npm run importar                          (lee data/INVENTARIO.xlsx)
//       npm run importar -- ruta/al/archivo.xlsx
// Necesita en .env.local: NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { hojaConocida, normalizarFila } from "../lib/mapeo-planilla.mjs";
import { leerExcel } from "./leer-excel.mjs";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archivo = process.argv[2] ?? path.join(raiz, "data", "INVENTARIO.xlsx");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !clave) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}
if (!fs.existsSync(archivo)) {
  console.error(`No encuentro el Excel en: ${archivo}`);
  process.exit(1);
}

const sb = createClient(url, clave, { auth: { persistSession: false } });

for (const h of leerExcel(archivo)) {
  const conf = hojaConocida(h.hoja);
  const filas = h.filas.map((f) => normalizarFila(f, conf, h.margen)).filter(Boolean);
  const { data, error } = await sb.rpc("aplicar_planilla", {
    p_categoria: conf.categoria,
    p_filas: filas,
    p_completa: true,
  });
  console.log(`${h.hoja.padEnd(14)} →`, error ? `ERROR: ${error.message}` : data);
}
console.log("\nListo. Si la web ya está publicada, se actualiza sola en hasta 5 minutos.");
