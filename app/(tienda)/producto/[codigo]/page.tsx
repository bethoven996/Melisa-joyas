import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  agotado,
  categoriaPorSlug,
  productoPorSlug,
  relacionados,
  slugCodigo,
  todosLosProductos,
} from "@/lib/productos";
import { linkWhatsApp, mensajeConsulta } from "@/lib/whatsapp";
import { TarjetaProducto } from "@/components/TarjetaProducto";
import { CompraProducto } from "@/components/CompraProducto";
import { Galeria } from "@/components/Galeria";
import { IconoWhatsApp } from "@/components/Iconos";
import { BotonFavorito } from "@/components/Favoritos";
import { Precio } from "@/components/Precio";

type Props = { params: Promise<{ codigo: string }> };

export const revalidate = 300;
// Productos nuevos que se cargan después del deploy también tienen página
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await todosLosProductos()).map((p) => ({ codigo: slugCodigo(p.codigo) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { codigo } = await params;
  const p = await productoPorSlug(codigo);
  return { title: p?.nombre ?? "Producto", openGraph: p?.imagen ? { images: [p.imagen] } : undefined };
}

export default async function PaginaProducto({ params }: Props) {
  const { codigo } = await params;
  const p = await productoPorSlug(codigo);
  if (!p) notFound();

  const cat = categoriaPorSlug(p.categoria);
  const sinStock = agotado(p);
  const pocas = p.stock !== null && p.stock > 0 && p.stock <= 2;
  const otros = await relacionados(p);

  return (
    <>
      <div className="mx-auto max-w-[1240px] px-6 pt-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> /{" "}
        <Link href={`/categoria/${p.categoria}`} className="hover:text-tinta">{cat?.nombre}</Link> / {p.nombre}
      </div>

      <section className="mx-auto flex max-w-[1240px] flex-wrap gap-12 px-6 py-8 lg:gap-14">
        <Galeria fotos={p.imagenes?.length ? p.imagenes : p.imagen ? [p.imagen] : []} alt={p.nombre} />

        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="etiqueta text-dorado">{p.tipo}</span>
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-serif text-[44px] font-medium leading-tight">{p.nombre}</h1>
              <BotonFavorito codigo={p.codigo} nombre={p.nombre} className="mt-2 shrink-0 border border-linea" />
            </div>
            <Precio p={p} grande />
            {sinStock && <span className="text-sm font-medium text-[#9c0006]">Sin stock por ahora</span>}
            {pocas && <span className="text-sm text-dorado">¡Quedan pocas unidades!</span>}
          </div>

          <CompraProducto producto={p} />

          <a
            href={linkWhatsApp(mensajeConsulta(p.nombre, p.codigo))}
            target="_blank"
            rel="noopener"
            className="boton boton-borde w-full"
          >
            <IconoWhatsApp size={20} /> Consultar por WhatsApp
          </a>

          <div className="divide-y divide-linea border-y border-linea">
            <details className="py-4" open>
              <summary className="cursor-pointer list-none font-medium">Descripción</summary>
              <p className="mt-2 leading-relaxed text-tinta-suave">
                {p.descripcion ?? `${p.nombre} — ${p.tipo}. Código ${p.codigo}.`}
              </p>
            </details>
            <details className="py-4">
              <summary className="cursor-pointer list-none font-medium">Envíos y retiro</summary>
              <p className="mt-2 leading-relaxed text-tinta-suave">[Costos de envío, tiempos y punto de retiro.]</p>
            </details>
            <details className="py-4">
              <summary className="cursor-pointer list-none font-medium">Cuidados de tu joya</summary>
              <p className="mt-2 leading-relaxed text-tinta-suave">
                [Recomendaciones: evitar perfume y agua, guardarla en su bolsita.]
              </p>
            </details>
          </div>
        </div>
      </section>

      {otros.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-6 pb-16">
          <h2 className="mb-7 font-serif text-4xl font-medium">Combinala con</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {otros.map((r) => (
              <TarjetaProducto key={r.codigo} p={r} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
