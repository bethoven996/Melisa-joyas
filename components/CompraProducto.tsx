"use client";

import { useState } from "react";
import { agotado, type Producto } from "@/lib/productos";
import { BotonAgregar } from "./BotonAgregar";

export function CompraProducto({ producto }: { producto: Producto }) {
  const [cantidad, setCantidad] = useState(1);
  const max = producto.stock ?? 99;
  if (agotado(producto)) return <BotonAgregar producto={producto} className="w-full" />;

  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex items-center border border-tinta">
        <button
          aria-label="Restar uno"
          onClick={() => setCantidad(Math.max(1, cantidad - 1))}
          className="h-12 w-12 text-xl"
        >
          −
        </button>
        <span className="w-8 text-center" aria-live="polite">{cantidad}</span>
        <button
          aria-label="Sumar uno"
          onClick={() => setCantidad(Math.min(max, cantidad + 1))}
          className="h-12 w-12 text-xl"
        >
          +
        </button>
      </div>
      <BotonAgregar producto={producto} cantidad={cantidad} className="flex-[1_1_200px]" />
    </div>
  );
}
