import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categorias } from "@/lib/config";
import { agotado, categoriaPorSlug, mismoTipo, productosDeCategoria, tiposDeCategoria } from "@/lib/productos";
import { TarjetaProducto } from "@/components/TarjetaProducto";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tipo?: string }> };

export const revalidate = 300;

export function generateStaticParams() {
  return categorias.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { tipo } = await searchParams;
  const nombre = categoriaPorSlug(slug)?.nombre ?? "Categoría";
  return { title: tipo ? `${nombre} · ${tipo}` : nombre };
}

export default async function Categoria({ params, searchParams }: Props) {
  const { slug } = await params;
  const { tipo } = await searchParams;
  const cat = categoriaPorSlug(slug);
  if (!cat) notFound();

  const todos = await productosDeCategoria(slug);
  const tipos = tiposDeCategoria(slug, todos);
  const tipoActual = tipo ? tipos.find((t) => mismoTipo(t, tipo)) : undefined;

  // Los agotados van al final
  const productos = todos
    .filter((p) => !tipoActual || mismoTipo(p.tipo, tipoActual))
    .sort((a, b) => Number(agotado(a)) - Number(agotado(b)));

  const chip = (activo: boolean) =>
    `whitespace-nowrap border px-4 py-2 text-[13px] uppercase tracking-[0.08em] transition-colors ${
      activo ? "border-tinta bg-tinta text-fondo" : "border-linea bg-white hover:border-tinta"
    }`;

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> /{" "}
        {tipoActual ? (
          <>
            <Link href={`/categoria/${slug}`} className="hover:text-tinta">{cat.nombre}</Link> / {tipoActual}
          </>
        ) : (
          cat.nombre
        )}
      </nav>
      <h1 className="mb-2 font-serif text-5xl font-medium">{tipoActual ? `${cat.nombre} · ${tipoActual}` : cat.nombre}</h1>
      <p className={`text-sm text-gris ${tipos.length ? "mb-6" : "mb-10"}`}>
        {productos.length} {productos.length === 1 ? "producto" : "productos"}
      </p>

      {tipos.length > 0 && (
        <div className="-mx-6 mb-10 flex gap-2 overflow-x-auto px-6 pb-1">
          <Link href={`/categoria/${slug}`} className={chip(!tipoActual)}>Todos</Link>
          {tipos.map((t) => (
            <Link key={t} href={`/categoria/${slug}?tipo=${encodeURIComponent(t)}`} className={chip(t === tipoActual)}>
              {t}
            </Link>
          ))}
        </div>
      )}

      {productos.length === 0 ? (
        <p className="py-16 text-center text-tinta-suave">
          {tipoActual ? "Estamos cargando este tipo." : "Estamos cargando esta categoría."} Escribinos por WhatsApp y te contamos qué hay disponible.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {productos.map((p) => (
            <TarjetaProducto key={p.codigo} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
