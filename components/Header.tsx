"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categorias, categoriasEnBarra, secciones, tienda } from "@/lib/config";
import { useCarrito } from "./Carrito";
import { IconoCorazon, useFavoritos } from "./Favoritos";
import { IconoBolsa, IconoBuscar, IconoCerrar, IconoMenu, IconoUsuario } from "./Iconos";

const icono = "relative flex h-11 w-11 items-center justify-center text-tinta transition-colors hover:text-dorado";
const contador = "absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-tinta px-1 text-[10px] text-fondo";

const enBarra = categorias.slice(0, categoriasEnBarra);
// Logotipo en texto: primera palabra grande, el resto chico debajo ("RUNA" / "ACCESORIOS")
const [palabra1, ...resto] = tienda.nombre.split(" ");
const marca = [palabra1, resto.join(" ")];
const enMas = categorias.slice(categoriasEnBarra);

export function Header() {
  const { cantidadTotal, abrir } = useCarrito();
  const { codigos: favoritos } = useFavoritos();
  const router = useRouter();
  const ruta = usePathname();
  const [menu, setMenu] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [mas, setMas] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const masRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (buscando) input.current?.focus();
  }, [buscando]);

  // Cerrar "Más" al tocar afuera o con Escape, y todo al cambiar de página
  useEffect(() => {
    if (!mas) return;
    const fuera = (e: MouseEvent) => !masRef.current?.contains(e.target as Node) && setMas(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMas(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [mas]);
  useEffect(() => {
    setMas(false);
    setMenu(false);
  }, [ruta]);

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    router.push(`/buscar?q=${encodeURIComponent(q.trim())}`);
    setBuscando(false);
  };

  const activo = (href: string) => ruta === href;
  const linkBarra = (href: string) =>
    `whitespace-nowrap text-[15px] tracking-[0.02em] transition-colors hover:text-dorado ${
      activo(href) ? "text-dorado underline decoration-1 underline-offset-[10px]" : "text-tinta"
    }`;

  return (
    <>
      <div className="bg-rosa px-4 py-2.5 text-center text-[13px] tracking-[0.06em] text-tinta">
        {tienda.barraSuperior}
      </div>

      <header className="sticky top-0 z-30 border-b border-linea bg-fondo/95 backdrop-blur">
        {/* Fila 1: logo · buscador · íconos */}
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-2 px-4 pb-2 pt-3 sm:px-6 lg:grid lg:grid-cols-[auto_1fr_auto] lg:gap-10">
          <div className="flex items-center gap-1">
            <button
              className={`${icono} -ml-2 lg:hidden`}
              aria-label={menu ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <IconoCerrar size={22} /> : <IconoMenu size={22} />}
            </button>

            {/* El logo siempre vuelve al inicio */}
            <Link href="/" aria-label={`${tienda.nombre} — inicio`} className="flex items-center">
              {tienda.logo ? (
                <Image src={tienda.logo} alt={tienda.nombre} width={900} height={579} priority sizes="140px" className="h-16 w-auto sm:h-20" />
              ) : (
                <span className="flex flex-col items-center leading-none">
                  <span className="text-[22px] font-normal uppercase tracking-[0.32em] sm:text-[28px]">{marca[0]}</span>
                  {marca[1] && (
                    <span className="mt-1.5 text-[9px] uppercase tracking-[0.5em] text-tinta-suave sm:text-[11px]">{marca[1]}</span>
                  )}
                </span>
              )}
            </Link>
          </div>

          {/* Buscador entre el logo y los íconos (escritorio) */}
          <form onSubmit={buscar} role="search" className="mx-auto hidden w-full max-w-[460px] lg:block">
            <label htmlFor="buscar-escritorio" className="sr-only">Buscar productos</label>
            <div className="flex items-center gap-2.5 border-b border-tinta/70 pb-1.5 transition-colors focus-within:border-tinta">
              <IconoBuscar size={20} className="shrink-0 text-tinta" />
              <input
                id="buscar-escritorio"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar"
                className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-tinta-suave"
              />
            </div>
          </form>

          <div className="flex items-center justify-end">
            <button onClick={() => setBuscando(!buscando)} aria-label="Buscar" aria-expanded={buscando} className={`${icono} lg:hidden`}>
              <IconoBuscar size={22} />
            </button>
            <Link href="/favoritos" aria-label={`Favoritos, ${favoritos.length} guardados`} title="Favoritos" className={icono}>
              <IconoCorazon size={22} />
              {favoritos.length > 0 && <span className={contador}>{favoritos.length}</span>}
            </Link>
            <Link href="/panel" aria-label="Ingresar al panel" title="Mi cuenta" className={icono}>
              <IconoUsuario size={22} />
            </Link>
            <button onClick={abrir} aria-label={`Abrir carrito, ${cantidadTotal} productos`} title="Carrito" className={icono}>
              <IconoBolsa size={22} />
              {cantidadTotal > 0 && <span className={contador}>{cantidadTotal}</span>}
            </button>
          </div>
        </div>

        {/* Buscador desplegable (celular) */}
        {buscando && (
          <form onSubmit={buscar} role="search" className="mx-auto flex max-w-[1240px] gap-2 px-4 pb-4 sm:px-6 lg:hidden">
            <label htmlFor="buscar" className="sr-only">Buscar productos</label>
            <input
              id="buscar"
              ref={input}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscá aros, cadenas, plata…"
              className="h-11 min-w-0 flex-1 border-b border-tinta bg-transparent px-1 text-base outline-none placeholder:text-gris"
            />
            <button className="boton boton-lleno">Buscar</button>
          </form>
        )}

        {/* Fila 2: secciones + categorías + Más (escritorio) */}
        <nav aria-label="Principal" className="mx-auto hidden max-w-[1240px] items-center justify-center gap-x-8 px-6 pb-4 pt-1 lg:flex">
          {secciones.map((s) => (
            <Link key={s.href} href={s.href} className={linkBarra(s.href)}>{s.nombre}</Link>
          ))}
          {enBarra.map((c) => (
            <Link key={c.slug} href={`/categoria/${c.slug}`} className={linkBarra(`/categoria/${c.slug}`)}>{c.nombre}</Link>
          ))}
          {enMas.length > 0 && (
            <div ref={masRef} className="relative">
              <button
                onClick={() => setMas(!mas)}
                aria-expanded={mas}
                aria-haspopup="true"
                className="flex items-center gap-1.5 text-[15px] tracking-[0.02em] transition-colors hover:text-dorado"
              >
                Más
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={`transition-transform ${mas ? "rotate-180" : ""}`}>
                  <path d="M5 9l7 7 7-7" />
                </svg>
              </button>
              {mas && (
                <ul className="absolute left-0 top-full z-40 mt-3 min-w-48 border border-linea bg-fondo py-2 shadow-lg">
                  {enMas.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/categoria/${c.slug}`} className="block px-5 py-2.5 text-[15px] hover:bg-fondo-2 hover:text-dorado">
                        {c.nombre}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </nav>

        {/* Menú celular */}
        {menu && (
          <nav aria-label="Principal" className="max-h-[70vh] overflow-y-auto border-t border-linea lg:hidden">
            {secciones.map((s) => (
              <Link key={s.href} href={s.href} className="block border-b border-linea px-6 py-4 text-sm uppercase tracking-[0.12em]">
                {s.nombre}
              </Link>
            ))}
            <p className="bg-fondo-2 px-6 pb-2 pt-4 text-xs uppercase tracking-[0.16em] text-gris">Categorías</p>
            {categorias.map((c) => (
              <Link key={c.slug} href={`/categoria/${c.slug}`} className="block border-b border-linea px-6 py-4 text-sm uppercase tracking-[0.12em]">
                {c.nombre}
              </Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
