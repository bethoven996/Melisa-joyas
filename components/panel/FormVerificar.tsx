"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/navegador";

export function FormVerificar() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const verificar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    const sb = supabaseNavegador();
    const { data } = await sb.auth.mfa.listFactors();
    const factor = data?.totp[0];
    if (!factor) {
      setCargando(false);
      return setError("No encontramos la verificación de esta cuenta. Salí y volvé a entrar.");
    }
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: codigo });
    if (error) {
      setCargando(false);
      setCodigo("");
      return setError("Código incorrecto o vencido. Probá con el que aparece ahora en la app.");
    }
    router.replace("/panel");
    router.refresh();
  };

  return (
    <form onSubmit={verificar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        Código
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
          className="h-14 border border-linea px-3 text-center text-2xl tracking-[0.5em]"
        />
      </label>
      {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      <button disabled={cargando || codigo.length !== 6} className="boton boton-lleno w-full">
        {cargando ? "Verificando…" : "Ingresar"}
      </button>
    </form>
  );
}
