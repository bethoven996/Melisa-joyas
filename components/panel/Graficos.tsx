"use client";

import { useState } from "react";
import { pesos } from "@/lib/panel/formato";

// Color de las barras (validado: contraste ≥ 3:1 contra el fondo blanco y suficiente saturación)
const BARRA = "#9a6a14";

/** Barras verticales por día, con tooltip al pasar el mouse / tocar y vista de tabla. */
export function BarrasDias({ datos }: { datos: { dia: string; etiqueta: string; total: number; ventas: number }[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const [tabla, setTabla] = useState(false);
  const max = Math.max(1, ...datos.map((d) => d.total));
  const ALTO = 160;
  // 4 líneas de referencia "redondas"
  const paso = Math.pow(10, Math.floor(Math.log10(max)));
  const tope = Math.ceil(max / paso) * paso;
  const marcas = [0.25, 0.5, 0.75, 1].map((f) => Math.round(tope * f));

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button onClick={() => setTabla(!tabla)} className="text-xs text-gris underline">
          {tabla ? "Ver gráfico" : "Ver como tabla"}
        </button>
      </div>
      {tabla ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-gris"><tr><th className="py-1 font-normal">Día</th><th className="py-1 text-right font-normal">Ventas</th><th className="py-1 text-right font-normal">Facturado</th></tr></thead>
            <tbody className="divide-y divide-linea">
              {[...datos].reverse().map((d) => (
                <tr key={d.dia}><td className="py-1">{d.etiqueta}</td><td className="py-1 text-right">{d.ventas}</td><td className="py-1 text-right">{pesos(d.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative" onMouseLeave={() => setActivo(null)}>
          {/* grilla recesiva */}
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: ALTO }} aria-hidden="true">
            {marcas.map((m) => (
              <div key={m} className="absolute inset-x-0 border-t border-[#efeae7]" style={{ bottom: (m / tope) * ALTO }}>
                <span className="absolute -top-2 right-0 bg-white pl-1 text-[10px] text-gris">{m >= 1000 ? `${Math.round(m / 1000)}k` : m}</span>
              </div>
            ))}
          </div>
          <div className="relative flex items-end gap-[2px] pr-8" style={{ height: ALTO }} role="img" aria-label="Facturación por día de los últimos 30 días">
            {datos.map((d, i) => (
              <button
                key={d.dia}
                type="button"
                onMouseEnter={() => setActivo(i)}
                onFocus={() => setActivo(i)}
                onClick={() => setActivo(i)}
                aria-label={`${d.etiqueta}: ${pesos(d.total)}, ${d.ventas} ventas`}
                className="group relative flex h-full flex-1 items-end"
              >
                <span
                  className="block w-full rounded-t-[4px] transition-opacity"
                  style={{
                    height: d.total ? Math.max(3, (d.total / tope) * ALTO) : 0,
                    background: BARRA,
                    opacity: activo === null || activo === i ? 1 : 0.45,
                  }}
                />
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between pr-8 text-[10px] text-gris" aria-hidden="true">
            <span>{datos[0]?.etiqueta}</span>
            <span>{datos[Math.floor(datos.length / 2)]?.etiqueta}</span>
            <span>{datos.at(-1)?.etiqueta}</span>
          </div>
          {activo !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap bg-tinta px-3 py-2 text-xs text-fondo shadow-lg"
              style={{ left: `calc(${((activo + 0.5) / datos.length) * 100}% - ${((activo + 0.5) / datos.length) * 32}px)` }}
            >
              <p className="font-medium">{datos[activo].etiqueta}</p>
              <p>{pesos(datos[activo].total)} · {datos[activo].ventas} {datos[activo].ventas === 1 ? "venta" : "ventas"}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Barras horizontales con el valor escrito al lado (una sola serie, sin leyenda). */
export function BarrasHorizontales({
  datos,
  formato = "pesos",
}: {
  datos: { nombre: string; valor: number; detalle?: string }[];
  formato?: "pesos" | "unidades";
}) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const fmt = (v: number) => (formato === "pesos" ? pesos(v) : `${v} u.`);
  if (datos.length === 0) return <p className="py-6 text-center text-sm text-gris">Sin datos este mes.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {datos.map((d) => (
        <li key={d.nombre} title={`${d.nombre}: ${fmt(d.valor)}${d.detalle ? ` · ${d.detalle}` : ""}`}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="truncate">{d.nombre}</span>
            <span className="shrink-0 font-medium">{fmt(d.valor)}</span>
          </div>
          <div className="h-2 bg-[#f3eeeb]">
            <div className="h-2 rounded-r-[4px]" style={{ width: `${(d.valor / max) * 100}%`, background: BARRA }} />
          </div>
          {d.detalle && <p className="mt-0.5 text-xs text-gris">{d.detalle}</p>}
        </li>
      ))}
    </ul>
  );
}
