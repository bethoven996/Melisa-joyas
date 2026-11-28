import Link from "next/link";
import { agotado, precio, slugCodigo, type Producto } from "@/lib/productos";
import { Foto } from "./Foto";
import { BotonAgregar } from "./BotonAgregar";

export function TarjetaProducto({ p }: { p: Producto }) {
  const sinStock = agotado(p);
  return (
    <article className="flex flex-col gap-3">
      <Link href={`/producto/${slugCodigo(p.codigo)}`} className="group flex flex-col gap-2.5">
        <div className="relative">
          <Foto src={p.imagen} alt={p.nombre} className="aspect-[4/5]" />
          {p.nuevo && !sinStock && (
            <span className="absolute left-3 top-3 bg-fondo px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em]">
              Nuevo
            </span>
          )}
          {sinStock && (
            <span className="absolute left-3 top-3 bg-tinta px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-fondo">
              Agotado
            </span>
          )}
        </div>
        <h3 className="text-base leading-snug group-hover:text-dorado">{p.nombre}</h3>
        <span className="text-[13px] text-gris">{p.tipo}</span>
        <span className="text-base font-medium">{precio(p.precio)}</span>
      </Link>
      <BotonAgregar producto={p} variante="borde" />
    </article>
  );
}
