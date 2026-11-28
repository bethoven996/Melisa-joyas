import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categorias } from "@/lib/config";
import { agotado, categoriaPorSlug, productosDeCategoria } from "@/lib/productos";
import { TarjetaProducto } from "@/components/TarjetaProducto";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export function generateStaticParams() {
  return categorias.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: categoriaPorSlug(slug)?.nombre ?? "Categoría" };
}

export default async function Categoria({ params }: Props) {
  const { slug } = await params;
  const cat = categoriaPorSlug(slug);
  if (!cat) notFound();

  // Los agotados van al final
  const productos = [...(await productosDeCategoria(slug))].sort(
    (a, b) => Number(agotado(a)) - Number(agotado(b))
  );

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> / {cat.nombre}
      </nav>
      <h1 className="mb-2 font-serif text-5xl font-medium">{cat.nombre}</h1>
      <p className="mb-10 text-sm text-gris">
        {productos.length} {productos.length === 1 ? "producto" : "productos"}
      </p>

      {productos.length === 0 ? (
        <p className="py-16 text-center text-tinta-suave">
          Estamos cargando esta categoría. Escribinos por WhatsApp y te contamos qué hay disponible.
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
