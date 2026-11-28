"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/navegador";

export function FormLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<"" | "cargando" | "olvido-enviado">("");
  const [error, setError] = useState("");

  const ingresar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setEstado("cargando");
    const { error } = await supabaseNavegador().auth.signInWithPassword({ email, password: clave });
    if (error) {
      setEstado("");
      setError(error.message.includes("Invalid") ? "Email o contraseña incorrectos" : error.message);
      return;
    }
    router.replace("/panel");
    router.refresh();
  };

  const olvide = async () => {
    setError("");
    if (!email) return setError("Escribí tu email y volvé a tocar “Olvidé mi contraseña”.");
    const { error } = await supabaseNavegador().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/panel/auth/callback?siguiente=/panel/clave`,
    });
    if (error) return setError(error.message);
    setEstado("olvido-enviado");
  };

  return (
    <form onSubmit={ingresar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 border border-linea px-3 text-base"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Contraseña
        <input
          type="password"
          required
          autoComplete="current-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className="h-12 border border-linea px-3 text-base"
        />
      </label>
      {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      {estado === "olvido-enviado" && (
        <p className="text-sm text-tinta-suave">Te mandamos un mail con un link para crear una contraseña nueva.</p>
      )}
      <button disabled={estado === "cargando"} className="boton boton-lleno mt-2 w-full">
        {estado === "cargando" ? "Ingresando…" : "Ingresar"}
      </button>
      <button type="button" onClick={olvide} className="text-sm text-gris underline">
        Olvidé mi contraseña
      </button>
    </form>
  );
}
