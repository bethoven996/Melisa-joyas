"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { descartarPedido } from "@/app/panel/acciones";

export function BotonDescartar({ id }: { id: string }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [cargando, iniciar] = useTransition();

  if (!confirmando) {
    return <button onClick={() => setConfirmando(true)} className="text-sm text-gris underline">Descartar</button>;
  }
  return (
    <span className="flex items-center gap-3 text-sm">
      ¿Descartar el pedido?
      <button
        disabled={cargando}
        onClick={() => iniciar(async () => { await descartarPedido(id); router.refresh(); })}
        className="font-medium text-[#9c0006] underline"
      >
        Sí
      </button>
      <button onClick={() => setConfirmando(false)} className="underline">No</button>
    </span>
  );
}
