// Genera data/productos.json desde el Excel: el catálogo de RESPALDO que usa la tienda
// mientras Supabase no esté configurado. Con Supabase andando, usá scripts/importar-excel.mjs.
//
// Uso:   npm run productos                       (lee data/INVENTARIO.xlsx)
//        npm run productos -- ruta/al/archivo.xlsx

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hojaConocida, normalizarFila } from "../lib/mapeo-planilla.mjs";
import { leerExcel } from "./leer-excel.mjs";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archivo = process.argv[2] ?? path.join(raiz, "data", "INVENTARIO.xlsx");
const carpetaFotos = path.join(raiz, "public", "productos");

if (!fs.existsSync(archivo)) {
  console.error(`No encuentro el Excel en: ${archivo}`);
  process.exit(1);
}

const slug = (c) => c.trim().toLowerCase().replace(/\s+/g, "-");
const buscarFoto = (codigo) => {
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const f = `${slug(codigo)}.${ext}`;
    if (fs.existsSync(path.join(carpetaFotos, f))) return `/productos/${f}`;
  }
};

const productos = [];
const salteados = [];
for (const h of leerExcel(archivo)) {
  const conf = hojaConocida(h.hoja);
  for (const f of h.filas) {
    const p = normalizarFila(f, conf, h.margen);
    if (!p) continue;
    if (!p.publicable) {
      if (f.descripcion) salteados.push(`${h.hoja} ${p.codigo}: ${p.motivo} ("${f.descripcion}")`);
      continue;
    }
    const imagen = buscarFoto(p.codigo);
    productos.push({
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: conf.categoria,
      tipo: p.tipo,
      precio: p.precio,
      ...(p.precio_oferta && { precioOferta: p.precio_oferta }),
      stock: p.stock,
      ...(imagen && { imagen }),
      ...(p.nuevo && { nuevo: true }),
      ...(p.destacado && { destacado: true }),
    });
  }
}

fs.writeFileSync(path.join(raiz, "data", "productos.json"), JSON.stringify(productos, null, 2) + "\n");
const porCat = productos.reduce((a, p) => ((a[p.categoria] = (a[p.categoria] ?? 0) + 1), a), {});
console.log(`✔ ${productos.length} productos → data/productos.json`, porCat);
if (salteados.length) {
  console.log(`\n⚠ Salteados. Completalos en el Excel:`);
  salteados.forEach((s) => console.log("   -", s));
}
