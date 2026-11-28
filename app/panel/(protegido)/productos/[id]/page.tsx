import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { urlFoto } from "@/lib/supabase/config";
import { slugCodigo } from "@/lib/productos";
import { categoriaPorSlug } from "@/lib/productos";
import { fechaHora, pesos } from "@/lib/panel/formato";
import { FotosProducto } from "@/components/panel/FotosProducto";

export const metadata: Metadata = { title: "Producto" };

type Props = { params: Promise<{ id: string }> };

export default async function DetalleProducto({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const sb = await supabaseServidor();
  const [{ data: p }, { data: vendidos }] = await Promise.all([
    sb.from("productos").select("*, producto_fotos(id, ruta, orden)").eq("id", id).maybeSingle(),
    sb.from("venta_items").select("cantidad, ventas!inner(estado)").eq("producto_id", id).neq("ventas.estado", "anulada"),
  ]);
  if (!p) notFound();

  const fotos = [...(p.producto_fotos ?? [])]
    .sort((a, b) => a.orden - b.orden)
    .map((f) => ({ id: f.id, url: urlFoto(f.ruta) }));
  const unidades = (vendidos ?? []).reduce((s, v) => s + v.cantidad, 0);

  return (
    <>
      <Link href="/panel/productos" className="text-sm text-gris hover:text-tinta">← Productos</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="etiqueta text-dorado">{p.codigo} · {categoriaPorSlug(p.categoria)?.nombre ?? p.categoria}</p>
          <h1 className="font-serif text-4xl font-medium">{p.nombre}</h1>
        </div>
        {p.activo && (
          <Link href={`/producto/${slugCodigo(p.codigo)}`} target="_blank" className="text-sm underline">Ver en la tienda ↗</Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <section className="bg-white p-5" aria-labelledby="t-fotos">
          <h2 id="t-fotos" className="mb-1 font-medium">Fotos</h2>
          <p className="mb-4 text-sm text-gris">La primera es la que se ve en la tienda. Se achican solas antes de subirse.</p>
          <FotosProducto productoId={p.id} carpeta={slugCodigo(p.codigo)} fotos={fotos} />
        </section>

        <section className="self-start bg-white p-5 text-sm" aria-labelledby="t-datos">
          <h2 id="t-datos" className="mb-3 font-medium">Datos (desde la planilla)</h2>
          <dl className="grid grid-cols-2 gap-y-2">
            <dt className="text-gris">Precio</dt><dd className="text-right font-medium">{pesos(Number(p.precio))}</dd>
            <dt className="text-gris">Costo</dt><dd className="text-right">{p.costo === null ? "—" : pesos(Number(p.costo))}</dd>
            <dt className="text-gris">Stock</dt><dd className="text-right">{p.stock ?? "sin dato"}</dd>
            <dt className="text-gris">Tipo</dt><dd className="text-right">{p.tipo ?? "—"}</dd>
            <dt className="text-gris">Vendidos</dt><dd className="text-right">{unidades}</dd>
            <dt className="text-gris">En la tienda</dt><dd className="text-right">{p.activo ? "Sí" : "No (oculto)"}</dd>
            <dt className="text-gris">Actualizado</dt><dd className="text-right">{fechaHora(p.actualizado)}</dd>
          </dl>
          <p className="mt-4 border-t border-linea pt-3 text-xs text-gris">
            Para cambiar precio, nombre o stock, editalo en la planilla: se actualiza solo en segundos.
          </p>
        </section>
      </div>
    </>
  );
}
