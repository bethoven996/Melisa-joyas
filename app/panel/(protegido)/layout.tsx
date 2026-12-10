import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { tienda } from "@/lib/config";
import { adminActual, falta2FA, supabaseServidor } from "@/lib/supabase/servidor";
import { NavPanel } from "@/components/panel/NavPanel";
import { cerrarSesion } from "../acciones";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServidor();
  // Con verificación en dos pasos activada, primero el código del celular
  if (await falta2FA(sb)) redirect("/panel/verificar");
  const admin = await adminActual();

  if (!admin) {
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) redirect("/panel/login");
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-fondo p-6 text-center">
        <p>La cuenta {user.email} no tiene permisos de administración.</p>
        <form action={cerrarSesion}>
          <button className="boton boton-borde">Salir</button>
        </form>
      </div>
    );
  }

  const [{ count: pedidos }, { data: pendPlanilla }] = await Promise.all([
    sb.from("pedidos").select("id", { count: "exact", head: true }).eq("entregado", false).neq("estado", "descartado"),
    sb.rpc("planilla_pendientes_count"),
  ]);

  return (
    <div className="min-h-screen bg-[#faf8f7] lg:flex">
      <NavPanel marca={tienda.nombre} pedidos={pedidos ?? 0} pendientesPlanilla={(pendPlanilla as number) ?? 0} />
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
