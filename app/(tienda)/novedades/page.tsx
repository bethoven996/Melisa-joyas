import type { Metadata } from "next";
import Link from "next/link";
import { novedades } from "@/lib/productos";
import { Listado } from "@/components/Listado";

export const metadata: Metadata = { title: "Novedades" };
export const revalidate = 300;

// Productos que tienen "nuevo" en la columna Notas de la planilla
export default async function Novedades() {
  return (
    <Listado
      titulo="Novedades"
      bajada="Lo último que llegó."
      productos={await novedades()}
      vacio={
        <>
          Pronto vamos a sumar piezas nuevas. Mientras tanto,{" "}
          <Link href="/joyas" className="underline">mirá todas las joyas</Link>.
        </>
      }
    />
  );
}
