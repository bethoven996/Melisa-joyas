"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/navegador";

export default function NuevaClave() {
  const router = useRouter();
  const [clave, setClave] = useState("");
  const [repetir, setRepetir] = useState("");
  const [error, setError] = useState("");

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clave.length < 12) return setError("Usá al menos 12 caracteres. Lo más fácil: 3 o 4 palabras que no tengan que ver entre sí.");
    if (clave !== repetir) return setError("Las contraseñas no coinciden.");
    const { error } = await supabaseNavegador().auth.updateUser({ password: clave });
    if (error) return setError(error.message);
    router.replace("/panel");
  };

  return (
    <form onSubmit={guardar} className="mx-auto flex max-w-[400px] flex-col gap-4 bg-white p-8">
      <h1 className="font-serif text-3xl font-medium">Nueva contraseña</h1>
      <label className="flex flex-col gap-1.5 text-sm">
        Contraseña nueva
        <input type="password" autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} className="h-12 border border-linea px-3 text-base" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Repetila
        <input type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className="h-12 border border-linea px-3 text-base" />
      </label>
      {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      <button className="boton boton-lleno">Guardar</button>
    </form>
  );
}
