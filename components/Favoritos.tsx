"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

// Favoritos del cliente: se guardan en su navegador (no necesita cuenta).
type Ctx = { codigos: string[]; es: (codigo: string) => boolean; alternar: (codigo: string) => void; cargado: boolean };

const FavoritosCtx = createContext<Ctx | null>(null);
const CLAVE = "favoritos-joyas";

export function FavoritosProvider({ children }: { children: React.ReactNode }) {
  const [codigos, setCodigos] = useState<string[]>([]);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const g = localStorage.getItem(CLAVE);
      if (g) setCodigos(JSON.parse(g));
    } catch {}
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(codigos));
    } catch {}
  }, [codigos, cargado]);

  const valor = useMemo<Ctx>(
    () => ({
      codigos,
      cargado,
      es: (c) => codigos.includes(c),
      alternar: (c) => setCodigos((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c])),
    }),
    [codigos, cargado]
  );

  return <FavoritosCtx.Provider value={valor}>{children}</FavoritosCtx.Provider>;
}

export function useFavoritos() {
  const c = useContext(FavoritosCtx);
  if (!c) throw new Error("useFavoritos tiene que usarse dentro de <FavoritosProvider>");
  return c;
}

export function IconoCorazon({ size = 22, lleno = false }: { size?: number; lleno?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={lleno ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />
    </svg>
  );
}

export function BotonFavorito({ codigo, nombre, className = "" }: { codigo: string; nombre: string; className?: string }) {
  const { es, alternar } = useFavoritos();
  const activo = es(codigo);
  return (
    <button
      type="button"
      onClick={() => alternar(codigo)}
      aria-pressed={activo}
      aria-label={activo ? `Quitar ${nombre} de favoritos` : `Guardar ${nombre} en favoritos`}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-fondo/85 transition-colors hover:bg-fondo ${
        activo ? "text-[#9c0006]" : "text-tinta"
      } ${className}`}
    >
      <IconoCorazon size={20} lleno={activo} />
    </button>
  );
}
