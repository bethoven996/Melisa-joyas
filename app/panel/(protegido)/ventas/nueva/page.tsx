import type { Metadata } from "next";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { urlFoto } from "@/lib/supabase/config";
import { FormVenta, type ProductoVenta, type PedidoPrevio } from "@/components/panel/FormVenta";

export const metadata: Metadata = { title: "Nueva venta" };

type Props = { searchParams: Promise<{ pedido?: string }> };

export default async function NuevaVenta({ searchParams }: Props) {
  const { pedido: pedidoId } = await searchParams;
  const sb = await supabaseServidor();

  const { data } = await sb
    .from("productos")
    .select("id, codigo, nombre, categoria, precio, precio_oferta, stock, producto_fotos(ruta, orden)")
    .eq("activo", true)
    .order("codigo");

  const productos: ProductoVenta[] = (data ?? []).map((p) => {
    const foto = [...(p.producto_fotos ?? [])].sort((a, b) => a.orden - b.orden)[0];
    return {
      id: p.id,
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: p.categoria,
      // Igual que la base: si hay oferta menor al precio normal, se cobra la oferta
      precio:
        p.precio_oferta !== null && Number(p.precio_oferta) < Number(p.precio) ? Number(p.precio_oferta) : Number(p.precio),
      stock: p.stock,
      foto: foto ? urlFoto(foto.ruta) : undefined,
    };
  });

  let pedido: PedidoPrevio | undefined;
  if (pedidoId) {
    const { data: ped } = await sb.from("pedidos").select("id, cliente, nota, items, estado").eq("id", pedidoId).maybeSingle();
    if (ped?.estado === "pendiente") {
      pedido = {
        id: ped.id,
        cliente: ped.cliente ?? "",
        nota: ped.nota ?? "",
        items: (ped.items as { producto_id: string; cantidad: number }[]).map((i) => ({ producto_id: i.producto_id, cantidad: i.cantidad })),
      };
    }
  }

  return (
    <>
      <h1 className="mb-6 font-serif text-4xl font-medium">{pedido ? "Confirmar pedido" : "Nueva venta"}</h1>
      <FormVenta productos={productos} pedido={pedido} />
    </>
  );
}
