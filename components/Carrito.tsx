"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ItemCarrito } from "@/lib/whatsapp";

type CarritoCtx = {
  items: ItemCarrito[];
  cantidadTotal: number;
  total: number;
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
  agregar: (item: Omit<ItemCarrito, "cantidad">, cantidad?: number) => void;
  cambiarCantidad: (codigo: string, cantidad: number) => void;
  quitar: (codigo: string) => void;
  vaciar: () => void;
};

const Ctx = createContext<CarritoCtx | null>(null);
const CLAVE = "carrito-joyas";

export function CarritoProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [cargado, setCargado] = useState(false);

  // El carrito se guarda en el navegador del cliente para que no se pierda al recargar.
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado) setItems(JSON.parse(guardado));
    } catch {}
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {}
  }, [items, cargado]);

  const valor = useMemo<CarritoCtx>(
    () => ({
      items,
      abierto,
      cantidadTotal: items.reduce((s, i) => s + i.cantidad, 0),
      total: items.reduce((s, i) => s + i.cantidad * i.precio, 0),
      abrir: () => setAbierto(true),
      cerrar: () => setAbierto(false),
      agregar: (item, cantidad = 1) => {
        setItems((prev) => {
          const existe = prev.find((i) => i.codigo === item.codigo);
          if (existe)
            return prev.map((i) =>
              i.codigo === item.codigo ? { ...i, cantidad: i.cantidad + cantidad } : i
            );
          return [...prev, { ...item, cantidad }];
        });
        setAbierto(true);
      },
      cambiarCantidad: (codigo, cantidad) =>
        setItems((prev) =>
          cantidad <= 0
            ? prev.filter((i) => i.codigo !== codigo)
            : prev.map((i) => (i.codigo === codigo ? { ...i, cantidad } : i))
        ),
      quitar: (codigo) => setItems((prev) => prev.filter((i) => i.codigo !== codigo)),
      vaciar: () => setItems([]),
    }),
    [items, abierto]
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useCarrito() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCarrito tiene que usarse dentro de <CarritoProvider>");
  return c;
}
