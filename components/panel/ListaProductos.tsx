"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { categorias } from "@/lib/config";
import { pesos } from "@/lib/panel/formato";

export type FilaProducto = {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  costo: number | null;
  precio: number;
  oferta: number | null;
  stock: number | null;
  activo: boolean;
  fotos: number;
  foto?: string;
};

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ListaProductos({ filas }: { filas: FilaProducto[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [filtro, setFiltro] = useState<"" | "sin-foto" | "stock-bajo" | "en-oferta" | "ocultos">("");

  const visibles = useMemo(
    () =>
      filas.filter((f) => {
        if (cat && f.categoria !== cat) return false;
        if (filtro === "sin-foto" && (f.fotos > 0 || !f.activo)) return false;
        if (filtro === "stock-bajo" && !(f.activo && f.stock !== null && f.stock <= 1)) return false;
        if (filtro === "en-oferta" && !(f.activo && f.oferta)) return false;
        if (filtro === "ocultos" && f.activo) return false;
        if (!filtro && !f.activo) return false;
        return !q || sinAcentos(`${f.nombre} ${f.codigo}`).includes(sinAcentos(q));
      }),
    [filas, q, cat, filtro]
  );
  const sinFoto = filas.filter((f) => f.activo && f.fotos === 0).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre o código"
          aria-label="Buscar productos"
          className="h-11 min-w-0 flex-[1_1_240px] border border-linea bg-white px-3"
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoría" className="h-11 border border-linea bg-white px-3">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
        </select>
        <select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} aria-label="Filtro" className="h-11 border border-linea bg-white px-3">
          <option value="">En la tienda</option>
          <option value="sin-foto">Sin foto ({sinFoto})</option>
          <option value="stock-bajo">Stock 0 o 1</option>
          <option value="en-oferta">En oferta</option>
          <option value="ocultos">Ocultos</option>
        </select>
      </div>

      <div className="overflow-x-auto bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-linea text-left text-xs uppercase tracking-wider text-gris">
            <tr>
              <th className="p-3 font-normal">Producto</th>
              <th className="p-3 text-right font-normal">Costo</th>
              <th className="p-3 text-right font-normal">Precio</th>
              <th className="p-3 text-right font-normal">Margen</th>
              <th className="p-3 text-right font-normal">Stock</th>
              <th className="p-3 font-normal">Fotos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {visibles.map((f) => (
              <tr key={f.id} className="hover:bg-fondo">
                <td className="p-3">
                  <Link href={`/panel/productos/${f.id}`} className="flex items-center gap-3">
                    {f.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={f.foto} alt="" className="h-11 w-11 object-cover" />
                    ) : (
                      <span className="h-11 w-11 bg-foto" aria-hidden="true" />
                    )}
                    <span>
                      <span className="block font-medium hover:text-dorado">{f.nombre}</span>
                      <span className="text-xs text-gris">{f.codigo}{!f.activo && " · oculto"}</span>
                    </span>
                  </Link>
                </td>
                <td className="p-3 text-right text-gris">{f.costo === null ? "—" : pesos(f.costo)}</td>
                <td className="p-3 text-right">
                  {f.oferta ? (
                    <>
                      <span className="font-medium text-[#9c0006]">{pesos(f.oferta)}</span>
                      <s className="block text-xs text-gris">{pesos(f.precio)}</s>
                    </>
                  ) : (
                    pesos(f.precio)
                  )}
                </td>
                <td className="p-3 text-right text-gris">{f.costo ? `${Math.round(((f.oferta ?? f.precio) / f.costo - 1) * 100)}%` : "—"}</td>
                <td className={`p-3 text-right ${f.stock === 0 ? "font-medium text-[#9c0006]" : f.stock === 1 ? "text-[#7f6000]" : ""}`}>
                  {f.stock ?? "—"}
                </td>
                <td className="p-3">
                  <Link href={`/panel/productos/${f.id}`} className={f.fotos ? "text-gris underline" : "font-medium text-dorado underline"}>
                    {f.fotos ? `${f.fotos} foto${f.fotos > 1 ? "s" : ""}` : "Agregar"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="p-8 text-center text-gris">No hay productos con ese filtro.</p>}
      </div>
    </>
  );
}
