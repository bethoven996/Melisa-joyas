"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { eliminarPedido, marcarEntregado } from "@/app/panel/acciones";

export function AccionesPedido({ id, entregado }: { id: string; entregado: boolean }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState("");
  const [cargando, iniciar] = useTransition();

  const correr = (accion: () => ReturnType<typeof eliminarPedido>) =>
    iniciar(async () => {
      setError("");
      const r = await accion();
      if (!r.ok) setError(r.error);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <label className="flex cursor-pointer items-center gap-2 select-none">
        <input
          type="checkbox"
          checked={entregado}
          disabled={cargando}
          onChange={(e) => correr(() => marcarEntregado(id, e.target.checked))}
          className="h-5 w-5 accent-[#2d6a3a]"
        />
        Entregado
      </label>

      {confirmando ? (
        <span className="flex items-center gap-3">
          ¿Eliminar el pedido?
          <button
            disabled={cargando}
            onClick={() => correr(() => eliminarPedido(id))}
            className="font-medium text-[#9c0006] underline"
          >
            Sí, eliminar
          </button>
          <button onClick={() => setConfirmando(false)} className="underline">No</button>
        </span>
      ) : (
        <button onClick={() => setConfirmando(true)} className="text-gris underline">Eliminar</button>
      )}
      {error && <span className="text-[#9c0006]">{error}</span>}
    </div>
  );
}
