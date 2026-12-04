import Link from "next/link";
import type { Producto } from "@/lib/productos";
import { TarjetaProducto } from "./TarjetaProducto";

/** Página de listado genérica: ruta, título, cantidad y grilla de productos. */
export function Listado({
  titulo,
  bajada,
  productos,
  vacio,
  children,
}: {
  titulo: string;
  bajada?: string;
  productos: Producto[];
  vacio: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> / {titulo}
      </nav>
      <h1 className="mb-2 text-3xl uppercase tracking-[0.03em] sm:text-4xl">{titulo}</h1>
      {bajada && <p className="mb-2 max-w-[640px] text-tinta-suave">{bajada}</p>}
      <p className="mb-8 text-sm text-gris">
        {productos.length} {productos.length === 1 ? "producto" : "productos"}
      </p>
      {children}
      {productos.length === 0 ? (
        <div className="py-16 text-center text-tinta-suave">{vacio}</div>
      ) : (
        <Grilla productos={productos} />
      )}
    </div>
  );
}

export function Grilla({ productos }: { productos: Producto[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
      {productos.map((p) => (
        <TarjetaProducto key={p.codigo} p={p} />
      ))}
    </div>
  );
}
