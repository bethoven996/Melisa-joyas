import { NextResponse } from "next/server";
import { adminActual, supabaseServidor } from "@/lib/supabase/servidor";
import { esMesValido, fechaHora, mesActual, nombreCanal, nombreMedio, rangoMes } from "@/lib/panel/formato";

// Descarga las ventas del mes como CSV (se abre directo con Excel o Google Sheets)
export async function GET(req: Request) {
  if (!(await adminActual())) return new NextResponse("No autorizado", { status: 401 });

  const mesParam = new URL(req.url).searchParams.get("mes") ?? undefined;
  const mes = esMesValido(mesParam) ? mesParam : mesActual();
  const { desde, hasta } = rangoMes(mes);

  const sb = await supabaseServidor();
  const { data, error } = await sb
    .from("ventas")
    .select("fecha, canal, medio_pago, cliente, descuento, total, estado, nota, venta_items(codigo, nombre, cantidad, precio_unitario, costo_unitario)")
    .gte("fecha", desde)
    .lt("fecha", hasta)
    .order("fecha");
  if (error) return new NextResponse(error.message, { status: 500 });

  const celda = (v: unknown) => {
    let s = String(v ?? "");
    // Un texto que empieza con = + - @ Excel lo ejecuta como fórmula (ej. un "cliente" malicioso desde la web):
    // se le antepone ' para que quede como texto. Los números negativos se dejan igual.
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // Una fila por producto vendido; separador ";" para que Excel en español lo abra en columnas
  const filas = [["Fecha", "Estado", "Canal", "Medio de pago", "Cliente", "Código", "Producto", "Cantidad", "Precio unit.", "Costo unit.", "Subtotal", "Descuento venta", "Total venta", "Nota"]];
  for (const v of data) {
    v.venta_items.forEach((i, n) => {
      filas.push([
        fechaHora(v.fecha), v.estado, nombreCanal(v.canal), nombreMedio(v.medio_pago), v.cliente ?? "",
        i.codigo, i.nombre, String(i.cantidad), String(i.precio_unitario), String(i.costo_unitario ?? ""),
        String(Number(i.precio_unitario) * i.cantidad),
        n === 0 ? String(v.descuento) : "", n === 0 ? String(v.total) : "", n === 0 ? (v.nota ?? "") : "",
      ]);
    });
  }
  const csv = "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ventas-${mes}.csv"`,
    },
  });
}
