// Lee un .xlsx con el formato del inventario y devuelve las hojas como las manda el Apps Script.
import XLSX from "xlsx";
import { hojaConocida, normalizarEncabezado } from "../lib/mapeo-planilla.mjs";

export function leerExcel(archivo) {
  const wb = XLSX.readFile(archivo);
  return wb.SheetNames.filter((n) => hojaConocida(n)).map((nombre) => {
    const filas = XLSX.utils.sheet_to_json(wb.Sheets[nombre], { header: 1, defval: "" });
    const enc = (filas[0] ?? []).map(normalizarEncabezado);
    const iMargen = enc.findIndex((h) => h.startsWith("margen"));
    const margen = iMargen >= 0 ? Number(filas[1]?.[iMargen]) || 1 : 1;
    return {
      hoja: nombre.trim().toUpperCase(),
      margen,
      filas: filas
        .slice(1)
        .map((f) => Object.fromEntries(enc.map((h, i) => [h, f[i]]).filter(([h], i) => h && i !== iMargen)))
        .filter((o) => String(o.codigo ?? "").trim()),
    };
  });
}
