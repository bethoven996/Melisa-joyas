"use client";

import { agotado, precioFinal, type Producto } from "@/lib/productos";
import { useCarrito } from "./Carrito";

export function BotonAgregar({
  producto,
  cantidad = 1,
  variante = "lleno",
  className = "",
}: {
  producto: Producto;
  cantidad?: number;
  variante?: "lleno" | "borde";
  className?: string;
}) {
  const { agregar } = useCarrito();
  const sinStock = agotado(producto);

  return (
    <button
      type="button"
      disabled={sinStock}
      onClick={() =>
        agregar(
          { codigo: producto.codigo, nombre: producto.nombre, precio: precioFinal(producto) },
          cantidad
        )
      }
      className={`boton ${variante === "lleno" ? "boton-lleno" : "boton-borde"} ${className}`}
    >
      {sinStock ? (
        "Sin stock"
      ) : variante === "borde" ? (
        <>
          <span className="sm:hidden">Agregar</span>
          <span className="hidden sm:inline">Agregar al carrito</span>
        </>
      ) : (
        "Agregar al carrito"
      )}
    </button>
  );
}
