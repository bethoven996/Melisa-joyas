import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { falta2FA, supabaseServidor } from "@/lib/supabase/servidor";
import { FormVerificar } from "@/components/panel/FormVerificar";
import { cerrarSesion } from "../acciones";

export const metadata: Metadata = { title: "Verificación en dos pasos", robots: { index: false } };
export const dynamic = "force-dynamic";

// Segundo paso del login: el código de 6 números de la app de autenticación
export default async function Verificar() {
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/panel/login");
  if (!(await falta2FA(sb))) redirect("/panel");

  return (
    <div className="flex min-h-screen items-center justify-center bg-fondo px-4">
      <div className="w-full max-w-[400px] bg-white p-8 shadow-sm">
        <h1 className="font-serif text-3xl font-medium">Verificación</h1>
        <p className="mb-6 mt-2 text-sm text-tinta-suave">
          Abrí la app de autenticación del celular (Google Authenticator, Microsoft Authenticator…) y escribí el código de 6 números de <strong>Panel Runa</strong>.
        </p>
        <FormVerificar />
        <form action={cerrarSesion} className="mt-6 text-center">
          <button className="text-sm text-gris underline">Salir</button>
        </form>
      </div>
    </div>
  );
}
