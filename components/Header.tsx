"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoriasEnBarra, secciones, tienda } from "@/lib/config";
import type { MenuCategoria } from "@/lib/productos";
import { useCarrito } from "./Carrito";
import { IconoCorazon, useFavoritos } from "./Favoritos";
import { IconoBolsa, IconoBuscar, IconoCerrar, IconoMenu, IconoUsuario } from "./Iconos";

const icono = "relative flex h-11 w-11 items-center justify-center text-tinta transition-colors hover:text-dorado";
const contador = "absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-tinta px-1 text-[10px] text-fondo";

// Logotipo en texto: primera palabra grande, el resto chico debajo ("RUNA" / "ACCESORIOS")
const [palabra1, ...resto] = tienda.nombre.split(" ");
const marca = [palabra1, resto.join(" ")];
const linkTipo = (slug: string, tipo: string) => `/categoria/${slug}?tipo=${encodeURIComponent(tipo)}`;

const Flecha = ({ abierta, derecha = false }: { abierta?: boolean; derecha?: boolean }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    aria-hidden="true"
    className={`shrink-0 transition-transform ${derecha ? "-rotate-90" : abierta ? "rotate-180" : ""}`}
  >
    <path d="M5 9l7 7 7-7" />
  </svg>
);

export function Header({ menu: categoriasMenu }: { menu: MenuCategoria[] }) {
  const { cantidadTotal, abrir } = useCarrito();
  const { codigos: favoritos } = useFavoritos();
  const router = useRouter();
  const ruta = usePathname();
  const [menu, setMenu] = useState(false);
  const [buscando, setBuscando] = useState(false);
  // Desplegable abierto: el slug de una categoría, "mas" (menú Más), o null
  const [abierto, setAbierto] = useState<string | null>(null);
  const [subMas, setSubMas] = useState<string | null>(null); // categoría de "Más" que muestra sus tipos
  const [catMovil, setCatMovil] = useState<string | null>(null); // acordeón del celular
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const enBarra = categoriasMenu.slice(0, categoriasEnBarra);
  const enMas = categoriasMenu.slice(categoriasEnBarra);

  const abrirDesplegable = (id: string) => {
    clearTimeout(timer.current);
    if (id === "mas" && abierto !== "mas") setSubMas(null);
    setAbierto(id);
  };
  // Pequeña demora al salir con el mouse, para poder llegar al desplegable sin que se cierre
  const cerrarLuego = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAbierto(null), 180);
  };
  const cerrarTodo = () => {
    setAbierto(null);
    setMenu(false);
  };
  const mas = abierto === "mas";

  useEffect(() => {
    if (buscando) input.current?.focus();
  }, [buscando]);

  // Cerrar los desplegables al tocar afuera o con Escape, y todo al cambiar de página
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => !navRef.current?.contains(e.target as Node) && setAbierto(null);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(null);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);
  useEffect(() => {
    setAbierto(null);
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

        {/* Fila 2: secciones + categorías (con sus tipos al pasar el mouse) + Más (escritorio) */}
        <nav ref={navRef} aria-label="Principal" className="mx-auto hidden max-w-[1240px] items-center justify-center gap-x-8 px-6 pb-4 pt-1 lg:flex">
          {secciones.map((s) => (
            <Link key={s.href} href={s.href} className={linkBarra(s.href)}>{s.nombre}</Link>
          ))}

          {enBarra.map((c) => {
            const href = `/categoria/${c.slug}`;
            if (c.tipos.length === 0) {
              return <Link key={c.slug} href={href} className={linkBarra(href)}>{c.nombre}</Link>;
            }
            const esta = abierto === c.slug;
            return (
              <div key={c.slug} className="relative" onMouseEnter={() => abrirDesplegable(c.slug)} onMouseLeave={cerrarLuego}>
                <Link
                  href={href}
                  onClick={cerrarTodo}
                  onFocus={() => abrirDesplegable(c.slug)}
                  aria-haspopup="true"
                  aria-expanded={esta}
                  className={`flex items-center gap-1.5 ${linkBarra(href)} ${esta ? "text-dorado" : ""}`}
                >
                  {c.nombre}
                  <Flecha abierta={esta} />
                </Link>
                {esta && (
                  // pt-4: "puente" invisible para que el mouse llegue al desplegable sin cerrarlo
                  <div className="absolute left-1/2 top-full z-40 -translate-x-1/2 pt-4">
                    <ListaTipos c={c} alElegir={cerrarTodo} />
                  </div>
                )}
              </div>
            );
          })}

          {enMas.length > 0 && (
            <div className="relative" onMouseEnter={() => abrirDesplegable("mas")} onMouseLeave={cerrarLuego}>
              <button
                onClick={() => (mas ? setAbierto(null) : abrirDesplegable("mas"))}
                aria-expanded={mas}
                aria-haspopup="true"
                className={`flex items-center gap-1.5 text-[15px] tracking-[0.02em] transition-colors hover:text-dorado ${mas ? "text-dorado" : ""}`}
              >
                Más
                <Flecha abierta={mas} />
              </button>
              {mas && (
                <div className="absolute left-0 top-full z-40 pt-4">
                  <div className="flex">
                    <ul className="w-56 border border-linea bg-white py-2 shadow-[0_12px_30px_-12px_rgba(30,26,29,0.25)]">
                      {enMas.map((c) => (
                        <li key={c.slug} onMouseEnter={() => setSubMas(c.tipos.length ? c.slug : null)}>
                          <Link
                            href={`/categoria/${c.slug}`}
                            onClick={cerrarTodo}
                            onFocus={() => setSubMas(c.tipos.length ? c.slug : null)}
                            className={`flex items-center justify-between gap-3 px-6 py-2.5 text-[14px] uppercase tracking-[0.08em] transition-colors ${
                              subMas === c.slug ? "bg-fondo text-dorado" : "text-tinta hover:text-dorado"
                            }`}
                          >
                            {c.nombre}
                            {c.tipos.length > 0 && <Flecha derecha />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {(() => {
                      const sub = enMas.find((c) => c.slug === subMas);
                      return sub ? <ListaTipos c={sub} alElegir={cerrarTodo} pegada /> : null;
                    })()}
                  </div>
                </div>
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
            {categoriasMenu.map((c) => (
              <div key={c.slug} className="border-b border-linea">
                <div className="flex items-center">
                  <Link href={`/categoria/${c.slug}`} onClick={cerrarTodo} className="flex-1 px-6 py-4 text-sm uppercase tracking-[0.12em]">
                    {c.nombre}
                  </Link>
                  {c.tipos.length > 0 && (
                    <button
                      onClick={() => setCatMovil(catMovil === c.slug ? null : c.slug)}
                      aria-expanded={catMovil === c.slug}
                      aria-label={`Ver tipos de ${c.nombre}`}
                      className="flex h-12 w-14 items-center justify-center text-tinta-suave"
                    >
                      <Flecha abierta={catMovil === c.slug} />
                    </button>
                  )}
                </div>
                {catMovil === c.slug && (
                  <div className="bg-fondo-2 pb-2">
                    {c.tipos.map((t) => (
                      <Link key={t} href={linkTipo(c.slug, t)} onClick={cerrarTodo} className="block px-10 py-3 text-[13px] uppercase tracking-[0.1em]">
                        {t}
                      </Link>
                    ))}
                    <Link href={`/categoria/${c.slug}`} onClick={cerrarTodo} className="block px-10 py-3 text-[12px] uppercase tracking-[0.1em] text-tinta-suave">
                      Ver todo {c.nombre}
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}

/** Caja blanca con los tipos de una categoría + "Ver todo" */
function ListaTipos({ c, alElegir, pegada = false }: { c: MenuCategoria; alElegir: () => void; pegada?: boolean }) {
  return (
    <ul
      aria-label={`Tipos de ${c.nombre}`}
      className={`w-60 border border-linea bg-white py-2 shadow-[0_12px_30px_-12px_rgba(30,26,29,0.25)] ${pegada ? "-ml-px" : ""}`}
    >
      {c.tipos.map((t) => (
        <li key={t}>
          <Link
            href={linkTipo(c.slug, t)}
            onClick={alElegir}
            className="block px-6 py-2.5 text-[14px] uppercase tracking-[0.08em] text-tinta transition-colors hover:bg-fondo hover:text-dorado"
          >
            {t}
          </Link>
        </li>
      ))}
      <li className="mx-6 mt-2 border-t border-linea pt-2">
        <Link href={`/categoria/${c.slug}`} onClick={alElegir} className="block py-2.5 text-[13px] uppercase tracking-[0.08em] text-tinta-suave hover:text-dorado">
          Ver todo {c.nombre}
        </Link>
      </li>
    </ul>
  );
}
