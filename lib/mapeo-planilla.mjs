// Reglas compartidas para leer la planilla (Google Sheets o el Excel).
// Lo usan: la ruta /api/planilla, scripts/importar-excel.mjs y scripts/excel-a-productos.mjs.

/** Nombre de la pestaña → categoría de la web y palabra que se antepone al nombre. */
export const HOJAS = {
  "AROS PLATA": { categoria: "aros", prefijo: "Aros" },
  PULSERAS: { categoria: "pulseras", prefijo: "Pulsera" },
  "ANILLOS ACERO": { categoria: "anillos", prefijo: "Anillo" },
  CADENITAS: { categoria: "cadenas", prefijo: "Cadena" },
  GARGANTILLAS: { categoria: "gargantillas", prefijo: "Gargantilla" },
  DIJES: { categoria: "dijes", prefijo: "Dije" },
};

/** "Precio Venta" → "precio_venta", "DESCRIPCIÓN" → "descripcion" */
export const normalizarEncabezado = (h) =>
  String(h ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

export const hojaConocida = (nombre) => {
  const n = String(nombre ?? "").trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(HOJAS, n) ? HOJAS[n] : null;
};

const capitalizar = (s) =>
  s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)(\p{L})/gu, (_, esp, l) => esp + l.toUpperCase());

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

const pareceDePrueba = (d) => d.length <= 4 || /^bla\b/i.test(d);

/**
 * Convierte una fila cruda (claves = encabezados normalizados) en lo que espera aplicar_planilla().
 * @param {Record<string, unknown>} fila
 * @param {{prefijo: string}} hoja
 * @param {number} [margen] margen de la hoja (celda J2), 1 = 100%
 */
export function normalizarFila(fila, hoja, margen = 1) {
  const codigo = String(fila.codigo ?? "").trim();
  if (!codigo) return null;

  const desc = String(fila.descripcion ?? "").trim();
  const tipo = String(fila.tipo ?? "").trim();
  const costo = num(fila.costo);
  let precio = num(fila.precio_venta ?? fila.precio);
  if (!precio && costo) precio = Math.round(costo * (1 + (num(margen) ?? 1)));
  // "Precio oferta": solo cuenta si es menor al precio normal
  const ofertaN = num(fila.precio_oferta);
  const precioOferta = ofertaN && precio && ofertaN < precio ? ofertaN : null;
  const stockN = num(fila.stock);
  const notas = String(fila.notas ?? "").toLowerCase();

  const publicable = Boolean(desc) && !pareceDePrueba(desc) && !/^categor/i.test(tipo) && Boolean(precio);

  const base = capitalizar(desc || codigo);
  const nombre = base.toLowerCase().startsWith(hoja.prefijo.toLowerCase().slice(0, 4))
    ? base
    : `${hoja.prefijo} ${base}`;

  return {
    codigo,
    nombre,
    tipo: tipo ? capitalizar(tipo) : hoja.prefijo,
    costo,
    precio: precio ?? 0,
    precio_oferta: precioOferta,
    stock: stockN === null ? null : Math.max(0, Math.round(stockN)),
    nuevo: notas.includes("nuevo"),
    destacado: notas.includes("destacado"),
    publicable,
    motivo: publicable ? undefined : !desc ? "sin descripción" : !precio ? "sin precio" : "descripción de prueba",
  };
}
