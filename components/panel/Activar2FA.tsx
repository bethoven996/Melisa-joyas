"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/navegador";

type Alta = { id: string; qr: string; secreto: string };

/** Activar / desactivar la verificación en dos pasos (código de una app en el celular) */
export function Activar2FA({ activa }: { activa: boolean }) {
  const router = useRouter();
  const [alta, setAlta] = useState<Alta | null>(null);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [confirmandoBaja, setConfirmandoBaja] = useState(false);

  const empezar = async () => {
    setError("");
    setCargando(true);
    const sb = supabaseNavegador();
    // Borra intentos anteriores que quedaron a medias
    const { data: lista } = await sb.auth.mfa.listFactors();
    for (const f of lista?.all ?? []) {
      if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Panel Runa ${Date.now()}`, issuer: "Panel Runa" });
    setCargando(false);
    if (error || !data) return setError(error?.message ?? "No se pudo empezar. Probá de nuevo.");
    setAlta({ id: data.id, qr: data.totp.qr_code, secreto: data.totp.secret });
  };

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alta) return;
    setError("");
    setCargando(true);
    const { error } = await supabaseNavegador().auth.mfa.challengeAndVerify({ factorId: alta.id, code: codigo });
    setCargando(false);
    if (error) {
      setCodigo("");
      return setError("Código incorrecto. Escribí el que aparece ahora en la app.");
    }
    setAlta(null);
    router.refresh();
  };

  const desactivar = async () => {
    setError("");
    setCargando(true);
    const sb = supabaseNavegador();
    const { data } = await sb.auth.mfa.listFactors();
    for (const f of data?.all ?? []) {
      const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
      if (error) {
        setCargando(false);
        return setError(error.message);
      }
    }
    setCargando(false);
    setConfirmandoBaja(false);
    router.refresh();
  };

  if (activa) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="border border-[#9cc9a4] bg-[#eef7ef] px-4 py-3 text-sm text-[#2d6a3a]">
          ✓ Activada. Cada vez que entres al panel te va a pedir el código de la app.
        </p>
        {confirmandoBaja ? (
          <span className="flex flex-wrap items-center gap-3 text-sm">
            ¿Desactivarla? El panel va a quedar protegido solo con la contraseña.
            <button disabled={cargando} onClick={desactivar} className="font-medium text-[#9c0006] underline">Sí, desactivar</button>
            <button onClick={() => setConfirmandoBaja(false)} className="underline">No</button>
          </span>
        ) : (
          <button onClick={() => setConfirmandoBaja(true)} className="text-sm text-gris underline">Desactivar</button>
        )}
        {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      </div>
    );
  }

  if (!alta) {
    return (
      <div className="flex flex-col items-start gap-3">
        <button onClick={empezar} disabled={cargando} className="boton boton-lleno">
          {cargando ? "Preparando…" : "Activar verificación en dos pasos"}
        </button>
        {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={confirmar} className="flex flex-col gap-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-tinta-suave">
        <li>Instalá en el celular <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong> (gratis).</li>
        <li>En la app tocá <strong>+</strong> → <strong>Escanear código QR</strong> y apuntá a este código.</li>
        <li>Escribí abajo el número de 6 cifras que te muestra la app.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={alta.qr} alt="Código QR para la app de autenticación" className="h-48 w-48 border border-linea bg-white p-2" />
      <p className="text-xs text-gris">
        ¿No podés escanear? Cargá esta clave a mano: <code className="break-all bg-fondo px-1">{alta.secreto}</code>
      </p>
      <label className="flex max-w-[260px] flex-col gap-1.5 text-sm">
        Código de la app
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
          className="h-12 border border-linea px-3 text-center text-xl tracking-[0.4em]"
        />
      </label>
      {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
      <div className="flex items-center gap-4">
        <button disabled={cargando || codigo.length !== 6} className="boton boton-lleno">
          {cargando ? "Verificando…" : "Confirmar y activar"}
        </button>
        <button type="button" onClick={() => setAlta(null)} className="text-sm text-gris underline">Cancelar</button>
      </div>
    </form>
  );
}
