import Link from "next/link";
import { agotado, enOferta, porcentajeOff, slugCodigo, type Producto } from "@/lib/productos";
import { Foto } from "./Foto";
import { BotonAgregar } from "./BotonAgregar";
import { BotonFavorito } from "./Favoritos";
import { Precio } from "./Precio";

export function TarjetaProducto({ p }: { p: Producto }) {
  const sinStock = agotado(p);
  const etiqueta = sinStock
    ? { texto: "Agotado", clase: "bg-tinta text-fondo" }
    : enOferta(p)
      ? { texto: `${porcentajeOff(p)}% OFF`, clase: "bg-[#9c0006] text-white" }
      : p.nuevo
        ? { texto: "Nuevo", clase: "bg-fondo text-tinta" }
        : null;

  return (
    <article className="relative flex flex-col gap-3">
      <Link href={`/producto/${slugCodigo(p.codigo)}`} className="group flex flex-col gap-2.5">
        <div className="relative">
          <Foto src={p.imagen} alt={p.nombre} className="aspect-[4/5]" />
          {etiqueta && (
            <span className={`absolute left-3 top-3 px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em] ${etiqueta.clase}`}>
              {etiqueta.texto}
            </span>
          )}
        </div>
        <h3 className="text-base leading-snug group-hover:text-dorado">{p.nombre}</h3>
        <span className="text-[13px] text-gris">{p.tipo}</span>
        <Precio p={p} />
      </Link>
      {/* El corazón va afuera del link para que tocarlo no abra el producto */}
      <BotonFavorito codigo={p.codigo} nombre={p.nombre} className="absolute right-2 top-2" />
      <BotonAgregar producto={p} variante="borde" />
    </article>
  );
}
