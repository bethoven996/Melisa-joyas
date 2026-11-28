"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { anularVenta, marcarEntregada } from "@/app/panel/acciones";

export function AccionesVenta({ id, estado }: { id: string; estado: string }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [cargando, iniciar] = useTransition();
  const [msj, setMsj] = useState("");

  const correr = (accion: () => Promise<{ ok: boolean; error?: string; aviso?: string }>) =>
    iniciar(async () => {
      const r = await accion();
      setMsj(r.ok ? (r.aviso ?? "") : (r.error ?? "Error"));
      setConfirmando(false);
      router.refresh();
    });

  return (
    <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-linea pt-3 text-sm">
      {estado === "pagada" && (
        <button disabled={cargando} onClick={() => correr(() => marcarEntregada(id))} className="underline hover:text-dorado">
          Marcar entregada
        </button>
      )}
      {confirmando ? (
        <>
          <span>¿Anular? El stock vuelve a sumarse.</span>
          <button disabled={cargando} onClick={() => correr(() => anularVenta(id))} className="font-medium text-[#9c0006] underline">
            Sí, anular
          </button>
          <button onClick={() => setConfirmando(false)} className="underline">No</button>
        </>
      ) : (
        <button onClick={() => setConfirmando(true)} className="text-gris underline hover:text-[#9c0006]">Anular</button>
      )}
      {msj && <span className="text-gris">{msj}</span>}
    </div>
  );
}
