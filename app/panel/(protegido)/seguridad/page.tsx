import type { Metadata } from "next";
import Link from "next/link";
import { adminActual, supabaseServidor } from "@/lib/supabase/servidor";
import { Activar2FA } from "@/components/panel/Activar2FA";

export const metadata: Metadata = { title: "Seguridad" };

export default async function Seguridad() {
  const sb = await supabaseServidor();
  const admin = await adminActual();
  const { data } = await sb.auth.mfa.listFactors();
  const activa = (data?.totp.length ?? 0) > 0;

  const tarjeta = "bg-white p-6";
  return (
    <>
      <h1 className="font-serif text-4xl font-medium">Seguridad</h1>
      <p className="mb-6 mt-2 text-sm text-tinta-suave">Cuenta: {admin?.email}</p>

      <div className="flex max-w-[720px] flex-col gap-4">
        <section className={tarjeta}>
          <h2 className="mb-1 font-serif text-2xl font-medium">Verificación en dos pasos</h2>
          <p className="mb-4 text-sm text-tinta-suave">
            Además de la contraseña, el panel te pide un código que cambia cada 30 segundos en una app del celular.
            Si alguien consigue tu contraseña, igual no puede entrar.
          </p>
          <Activar2FA activa={activa} />
        </section>

        <section className={tarjeta}>
          <h2 className="mb-1 font-serif text-2xl font-medium">Contraseña</h2>
          <p className="mb-4 text-sm text-tinta-suave">Usá una que no uses en ningún otro lado, de 12 caracteres o más.</p>
          <Link href="/panel/clave" className="boton boton-borde">Cambiar contraseña</Link>
        </section>

        <section className={tarjeta}>
          <h2 className="mb-1 font-serif text-2xl font-medium">Copia de seguridad</h2>
          <p className="mb-4 text-sm text-tinta-suave">
            Descarga en un archivo todos los productos, ventas, pedidos y movimientos de stock. Guardala en tu compu o en
            el Drive una vez por mes. Las fotos no van incluidas.
          </p>
          <a href="/panel/seguridad/respaldo" className="boton boton-borde">Descargar copia de seguridad</a>
        </section>
      </div>
    </>
  );
}
