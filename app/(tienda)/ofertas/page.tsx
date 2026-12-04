import type { Metadata } from "next";
import Link from "next/link";
import { ofertas } from "@/lib/productos";
import { Listado } from "@/components/Listado";

export const metadata: Metadata = { title: "Ofertas" };
export const revalidate = 300;

// Productos con "Precio oferta" en la planilla (menor al precio normal), ordenados por mayor descuento
export default async function Ofertas() {
  return (
    <Listado
      titulo="Ofertas"
      bajada="Piezas con precio especial, por tiempo limitado o hasta agotar stock."
      productos={await ofertas()}
      vacio={
        <>
          Ahora no hay ofertas activas. Seguinos para enterarte de las próximas, o{" "}
          <Link href="/joyas" className="underline">mirá todas las joyas</Link>.
        </>
      }
    />
  );
}
