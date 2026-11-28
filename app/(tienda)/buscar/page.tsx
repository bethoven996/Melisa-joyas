import type { Metadata } from "next";
import Link from "next/link";
import { agotado, todosLosProductos } from "@/lib/productos";
import { TarjetaProducto } from "@/components/TarjetaProducto";

export const metadata: Metadata = { title: "Buscar", robots: { index: false } };

type Props = { searchParams: Promise<{ q?: string }> };

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function Buscar({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const palabras = normalizar(q.trim().slice(0, 60)).split(/\s+/).filter(Boolean);

  // Coincide si TODAS las palabras aparecen en el nombre, tipo, categoría o código
  const resultados = palabras.length
    ? (await todosLosProductos())
        .filter((p) => {
          const texto = normalizar(`${p.nombre} ${p.tipo} ${p.categoria} ${p.codigo}`);
          return palabras.every((w) => texto.includes(w));
        })
        .sort((a, b) => Number(agotado(a)) - Number(agotado(b)))
    : [];

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> / Búsqueda
      </nav>
      <h1 className="mb-2 text-3xl uppercase tracking-[0.03em]">
        {q ? <>Resultados para “{q}”</> : "Buscar"}
      </h1>
      <p className="mb-10 text-sm text-gris">
        {resultados.length} {resultados.length === 1 ? "producto" : "productos"}
      </p>

      {resultados.length === 0 ? (
        <p className="py-16 text-center text-tinta-suave">
          No encontramos productos con esa búsqueda. Probá con otra palabra o{" "}
          <Link href="/" className="underline">mirá todas las categorías</Link>.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {resultados.map((p) => (
            <TarjetaProducto key={p.codigo} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
