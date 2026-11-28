// Prueba el Apps Script sin Google: simula la planilla con data/INVENTARIO.xlsx.
// Uso: node apps-script/probar-local.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import XLSX from "xlsx";
import { hojaConocida, normalizarFila } from "../lib/mapeo-planilla.mjs";

const raiz = fileURLToPath(new URL("..", import.meta.url));
let ok = 0, fail = 0;
const check = (c, m) => { c ? ok++ : fail++; console.log(c ? "  ✔" : "  ✘", m); };

// ── Planilla falsa a partir del Excel (Precio venta = Costo × (1+margen), como la fórmula) ──
const wb = XLSX.readFile(raiz + "/data/INVENTARIO.xlsx");
const hojas = wb.SheetNames.map((nombre) => {
  const datos = XLSX.utils.sheet_to_json(wb.Sheets[nombre], { header: 1, defval: "" });
  const enc = (datos[0] || []).map((h) => String(h).toLowerCase());
  const iC = enc.indexOf("costo"), iP = enc.indexOf("precio venta");
  const margen = Number(datos[1]?.[9] || 1);
  if (iC >= 0 && iP >= 0) datos.slice(1).forEach((f) => { if (f[iC] !== "") f[iP] = f[iC] * (1 + margen); });
  return {
    getName: () => nombre,
    datos,
    getDataRange: () => ({ getValues: () => datos.map((f) => [...f]) }),
    getRange: (fila, col) => ({ setValue: (v) => { datos[fila - 1][col - 1] = v; } }),
  };
});

const enviados = [];
const props = { API_URL: "https://ejemplo/api/planilla", SECRETO: "s3creto" };
const ctx = {
  console,
  SpreadsheetApp: { getActive: () => ({ getSheets: () => hojas, toast: () => {} }), flush: () => {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] }) },
  UrlFetchApp: {
    fetch: (url, op) => {
      enviados.push({ url, op, body: JSON.parse(op.payload) });
      return { getResponseCode: () => 200, getContentText: () => '{"ok":true,"resultado":{}}' };
    },
  },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
  ContentService: { createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }), MimeType: { JSON: "json" } },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(raiz + "/apps-script/Codigo.gs", "utf8"), ctx);

// Simula lo que hace /api/planilla con lo que recibe
const procesar = (body) =>
  body.hojas.flatMap((h) => {
    const conf = hojaConocida(h.hoja);
    return conf ? h.filas.map((f) => normalizarFila(f, conf, h.margen)).filter(Boolean) : [];
  });

console.log("1. Sincronizar todo");
const r = ctx.sincronizarTodo();
const env = enviados.at(-1);
check(r.ok, "responde ok");
check(env.op.headers["x-tienda-secreto"] === "s3creto", "manda el secreto en el header");
check(env.body.completa === true, "marca la sincronización como completa");
check(!env.body.hojas.some((h) => h.hoja === "COMPRAS"), "no manda la hoja COMPRAS");
const filas = procesar(env.body);
const publicables = filas.filter((f) => f.publicable);
check(publicables.length === 22, `22 productos publicables (igual que el script del Excel): ${publicables.length}`);
const ar5 = publicables.find((f) => f.codigo === "AR 005");
check(ar5?.nombre === "Aros Hojas" && ar5.precio === 7400, `AR 005 → ${JSON.stringify(ar5)}`);
check(!Object.keys(env.body.hojas[0].filas[0]).some((k) => k.startsWith("margen")), "la columna del margen no viaja como dato de producto");

console.log("\n2. Editar una fila");
const aros = hojas.find((h) => h.getName() === "AROS PLATA");
const rango = (f1, f2, c1, c2) => ({ getSheet: () => aros, getRow: () => f1, getLastRow: () => f2, getColumn: () => c1, getLastColumn: () => c2 });
ctx.alEditar({ range: rango(6, 6, 4, 4) });
let b = enviados.at(-1).body;
check(b.hojas[0].filas.length === 1 && b.hojas[0].filas[0].codigo === "AR 005", "manda solo esa fila");
check(!b.completa, "no es completa (no oculta nada)");

console.log("\n3. Cambiar el margen (J2)");
ctx.alEditar({ range: rango(2, 2, 10, 10) });
b = enviados.at(-1).body;
check(b.hojas[0].filas.length > 100, `manda la hoja entera (${b.hojas[0].filas.length} filas)`);

console.log("\n4. Editar una hoja que no es de productos");
const antes = enviados.length;
const compras = hojas.find((h) => h.getName() === "COMPRAS");
ctx.alEditar({ range: { getSheet: () => compras, getRow: () => 3, getLastRow: () => 3, getColumn: () => 1, getLastColumn: () => 1 } });
check(enviados.length === antes, "no manda nada");

console.log("\n5. La web pide escribir stock (doPost)");
const iStock = aros.datos[0].map((h) => String(h).toLowerCase()).indexOf("stock");
const malo = ctx.doPost({ postData: { contents: JSON.stringify({ secreto: "x", accion: "stock", items: [] }) } });
check(malo.ok === false, "rechaza un secreto incorrecto");
const res = ctx.doPost({ postData: { contents: JSON.stringify({ secreto: "s3creto", accion: "stock", items: [{ codigo: "AR 005", stock: 0 }, { codigo: "NO 999", stock: 3 }] }) } });
const filaAR5 = aros.datos.find((f) => String(f[0]).trim() === "AR 005");
check(res.ok && res.actualizados.length === 1 && res.actualizados[0] === "AR 005", `confirma solo lo que encontró: ${JSON.stringify(res.actualizados)}`);
check(filaAR5[iStock] === 0, "escribe el stock en la celda");

console.log(`\n${ok} ok, ${fail} fallas`);
process.exit(fail ? 1 : 0);
