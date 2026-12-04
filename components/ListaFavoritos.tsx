"use client";

import Link from "next/link";
import type { Producto } from "@/lib/productos";
import { useFavoritos, IconoCorazon } from "./Favoritos";
import { Grilla } from "./Listado";

export function ListaFavoritos({ productos }: { productos: Producto[] }) {
  const { codigos, cargado } = useFavoritos();
  const elegidos = codigos.map((c) => productos.find((p) => p.codigo === c)).filter((p): p is Producto => Boolean(p));

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> / Favoritos
      </nav>
      <h1 className="mb-2 text-3xl uppercase tracking-[0.03em] sm:text-4xl">Favoritos</h1>
      <p className="mb-8 text-sm text-gris">Se guardan en este dispositivo.</p>

      {!cargado ? null : elegidos.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center text-tinta-suave">
          <IconoCorazon size={36} />
          <p>Todavía no guardaste favoritos. Tocá el corazón de cualquier joya para guardarla acá.</p>
          <Link href="/joyas" className="boton boton-borde">Ver todas las joyas</Link>
        </div>
      ) : (
        <Grilla productos={elegidos} />
      )}
    </div>
  );
}
