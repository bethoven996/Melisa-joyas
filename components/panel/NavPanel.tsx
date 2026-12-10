"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cerrarSesion } from "@/app/panel/acciones";
import { BotonSincronizar } from "./BotonSincronizar";

const icono = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ICONO_TIENDA = icono("M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6");
const ICONO_SALIR = icono("M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11");
const ICONO_SEGURIDAD = icono("M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3zM9 12l2 2 4-4");

const LINKS = [
  { href: "/panel", nombre: "Inicio", icono: icono("M3 12l9-8 9 8M5 10v10h14V10") },
  { href: "/panel/ventas/nueva", nombre: "Nueva venta", icono: icono("M12 5v14M5 12h14"), destacado: true },
  { href: "/panel/ventas", nombre: "Ventas", icono: icono("M4 19h16M6 15l4-4 3 3 5-6") },
  { href: "/panel/pedidos", nombre: "Pedidos", icono: icono("M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2") },
  { href: "/panel/productos", nombre: "Productos", icono: icono("M6 3h12l3 5-9 13L3 8l3-5zM3 8h18") },
];

export function NavPanel({ marca, pedidos, pendientesPlanilla }: { marca: string; pedidos: number; pendientesPlanilla: number }) {
  const ruta = usePathname();
  const activo = (href: string) =>
    href === "/panel" ? ruta === "/panel" : href === "/panel/ventas" ? ruta === "/panel/ventas" : ruta.startsWith(href);

  const badge = (href: string) =>
    href === "/panel/pedidos" && pedidos > 0 ? (
      <span className="ml-auto rounded-full bg-dorado-claro px-2 py-0.5 text-xs font-medium text-tinta">{pedidos}</span>
    ) : null;

  return (
    <>
      {/* Escritorio: barra lateral */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-linea bg-white lg:flex">
        <div className="border-b border-linea px-6 py-6">
          <p className="etiqueta text-[11px] text-dorado">Panel</p>
          <p className="font-serif text-xl font-semibold leading-tight tracking-[0.06em]">{marca}</p>
        </div>
        <nav aria-label="Panel" className="flex flex-1 flex-col gap-1 p-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={activo(l.href) ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 text-[15px] ${
                l.destacado
                  ? "my-2 bg-tinta text-fondo hover:bg-[#3a3338]"
                  : activo(l.href)
                    ? "bg-fondo-2 font-medium"
                    : "hover:bg-fondo"
              }`}
            >
              {l.icono}
              {l.nombre}
              {badge(l.href)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t border-linea p-3 text-[15px]">
          <div className="px-3 pb-2">
            <BotonSincronizar pendientes={pendientesPlanilla} />
          </div>
          <Link
            href="/panel/seguridad"
            aria-current={ruta.startsWith("/panel/seguridad") ? "page" : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 ${ruta.startsWith("/panel/seguridad") ? "bg-fondo-2 font-medium" : "hover:bg-fondo"}`}
          >
            {ICONO_SEGURIDAD}
            Seguridad
          </Link>
          <Link href="/" className="flex items-center gap-3 px-3 py-2.5 hover:bg-fondo">
            {ICONO_TIENDA}
            Ir a la tienda
          </Link>
          <form action={cerrarSesion}>
            <button className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[#9c0006] hover:bg-fondo">
              {ICONO_SALIR}
              Salir del panel
            </button>
          </form>
        </div>
      </aside>

      {/* Celular: barra superior + barra inferior */}
      <header className="flex items-center justify-between border-b border-linea bg-white px-4 py-3 lg:hidden">
        <p className="font-serif text-lg font-semibold tracking-[0.06em]">{marca}</p>
        <div className="flex items-center gap-1 text-sm">
          <BotonSincronizar pendientes={pendientesPlanilla} compacto />
          <Link href="/panel/seguridad" aria-label="Seguridad" className="flex h-10 w-10 items-center justify-center text-tinta-suave">
            {ICONO_SEGURIDAD}
          </Link>
          <Link href="/" aria-label="Ir a la tienda" className="flex h-10 w-10 items-center justify-center text-tinta-suave">
            {ICONO_TIENDA}
          </Link>
          <form action={cerrarSesion}>
            <button className="flex h-10 items-center gap-1.5 px-2 text-[#9c0006]">
              {ICONO_SALIR}
              Salir
            </button>
          </form>
        </div>
      </header>
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-linea bg-white lg:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={activo(l.href) ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] ${
              l.destacado ? "text-dorado" : activo(l.href) ? "font-medium text-tinta" : "text-gris"
            }`}
          >
            {l.destacado ? (
              <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-tinta text-fondo shadow-md">{l.icono}</span>
            ) : (
              l.icono
            )}
            {l.destacado ? "Vender" : l.nombre}
            {l.href === "/panel/pedidos" && pedidos > 0 && (
              <span className="absolute right-[22%] top-1.5 h-2.5 w-2.5 rounded-full bg-dorado-claro" aria-label={`${pedidos} pendientes`} />
            )}
          </Link>
        ))}
      </nav>
    </>
  );
}
