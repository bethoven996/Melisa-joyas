import type { Metadata } from "next";
import Image from "next/image";
import { tienda } from "@/lib/config";
import { hayBaseDeDatos } from "@/lib/supabase/config";
import { FormLogin } from "@/components/panel/FormLogin";

export const metadata: Metadata = { title: "Ingresar al panel", robots: { index: false } };

export default function Login() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-fondo px-4">
      <div className="w-full max-w-[400px] bg-white p-8 shadow-sm">
        {tienda.logo ? (
          <h1 className="mb-6 flex justify-center">
            <Image src={tienda.logo} alt={tienda.nombre} width={1000} height={509} priority sizes="220px" className="h-auto w-[220px]" />
          </h1>
        ) : (
          <h1 className="mb-6 text-center font-serif text-3xl font-semibold tracking-[0.08em]">{tienda.nombre}</h1>
        )}
        <p className="etiqueta mb-8 text-center text-dorado">Panel de administración</p>
        {hayBaseDeDatos ? (
          <FormLogin />
        ) : (
          <p className="text-center text-sm leading-relaxed text-tinta-suave">
            Falta conectar Supabase. Completá <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code> (ver README).
          </p>
        )}
      </div>
    </div>
  );
}
