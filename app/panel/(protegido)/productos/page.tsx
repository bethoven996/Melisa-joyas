import type { Metadata } from "next";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { urlFoto } from "@/lib/supabase/config";
import { ListaProductos, type FilaProducto } from "@/components/panel/ListaProductos";

export const metadata: Metadata = { title: "Productos" };

export default async function Productos() {
  const sb = await supabaseServidor();
  const { data, error } = await sb
    .from("productos")
    .select("id, codigo, nombre, categoria, tipo, costo, precio, precio_oferta, stock, activo, producto_fotos(ruta, orden)")
    .order("codigo");

  const filas: FilaProducto[] = (data ?? []).map((p) => {
    const fotos = [...(p.producto_fotos ?? [])].sort((a, b) => a.orden - b.orden);
    return {
      id: p.id,
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: p.categoria,
      costo: p.costo === null ? null : Number(p.costo),
      precio: Number(p.precio),
      oferta: p.precio_oferta !== null && Number(p.precio_oferta) < Number(p.precio) ? Number(p.precio_oferta) : null,
      stock: p.stock,
      activo: p.activo,
      fotos: fotos.length,
      foto: fotos[0] ? urlFoto(fotos[0].ruta) : undefined,
    };
  });

  return (
    <>
      <h1 className="font-serif text-4xl font-medium">Productos</h1>
      <p className="mb-6 mt-2 text-sm text-tinta-suave">
        Precios, descripciones y stock se editan en la planilla y se actualizan solos. Acá cargás las fotos.
      </p>
      {error && <p className="text-[#9c0006]">{error.message}</p>}
      {filas.length === 0 && !error ? (
        <p className="bg-white p-10 text-center text-gris">
          Todavía no hay productos. Conectá la planilla o corré <code>npm run importar</code>.
        </p>
      ) : (
        <ListaProductos filas={filas} />
      )}
    </>
  );
}
