import { enOferta, porcentajeOff, precio, precioFinal, type Producto } from "@/lib/productos";

/** Precio del producto; si está en oferta muestra el normal tachado y el % de descuento. */
export function Precio({ p, grande = false }: { p: Producto; grande?: boolean }) {
  if (!enOferta(p)) {
    return <span className={grande ? "text-2xl font-medium" : "text-base font-medium"}>{precio(p.precio)}</span>;
  }
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${grande ? "text-2xl" : "text-base"} font-medium text-[#9c0006]`}>{precio(precioFinal(p))}</span>
      <s className={`${grande ? "text-base" : "text-[13px]"} text-gris`} aria-label={`Antes ${precio(p.precio)}`}>
        {precio(p.precio)}
      </s>
      <span className="text-xs font-medium text-[#9c0006]">{porcentajeOff(p)}% OFF</span>
    </span>
  );
}
