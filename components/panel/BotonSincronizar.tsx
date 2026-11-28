"use client";

import { useState, useTransition } from "react";
import { sincronizarPlanilla } from "@/app/panel/acciones";

export function BotonSincronizar({ pendientes, compacto = false }: { pendientes: number; compacto?: boolean }) {
  const [cargando, iniciar] = useTransition();
  const [msj, setMsj] = useState("");

  const sincronizar = () =>
    iniciar(async () => {
      const r = await sincronizarPlanilla();
      setMsj(r.ok ? (r.aviso ?? "Planilla sincronizada") : r.error);
      setTimeout(() => setMsj(""), 6000);
    });

  return (
    <div className="relative">
      <button
        onClick={sincronizar}
        disabled={cargando}
        title="Trae los cambios de la planilla y le escribe el stock de las ventas"
        className="flex items-center gap-2 text-left text-tinta-suave hover:text-tinta disabled:opacity-50"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={cargando ? "animate-spin" : ""}>
          <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" />
        </svg>
        {compacto ? "Sincronizar" : "Sincronizar planilla"}
        {pendientes > 0 && (
          <span className="rounded-full bg-[#fce8b2] px-1.5 text-[11px] text-[#7f6000]" title="Stocks que faltan escribir en la planilla">
            {pendientes}
          </span>
        )}
      </button>
      {msj && (
        <p role="status" className="absolute right-0 top-full z-50 mt-2 w-60 bg-tinta p-3 text-xs text-fondo shadow-lg lg:left-0 lg:right-auto lg:bottom-full lg:top-auto lg:mb-2">
          {msj}
        </p>
      )}
    </div>
  );
}
