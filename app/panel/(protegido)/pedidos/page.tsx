import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { fechaHora, pesos } from "@/lib/panel/formato";
import { BotonDescartar } from "@/components/panel/BotonDescartar";

export const metadata: Metadata = { title: "Pedidos" };

type Item = { codigo: string; nombre: string; cantidad: number; precio: number };

export default async function Pedidos() {
  const sb = await supabaseServidor();
  const [{ data: pendientes }, { data: recientes }] = await Promise.all([
    sb.from("pedidos").select("*").eq("estado", "pendiente").order("fecha", { ascending: false }),
    sb.from("pedidos").select("*").neq("estado", "pendiente").order("fecha", { ascending: false }).limit(20),
  ]);

  return (
    <>
      <h1 className="font-serif text-4xl font-medium">Pedidos de la web</h1>
      <p className="mb-6 mt-2 text-sm text-tinta-suave">
        Cada vez que alguien manda un pedido por WhatsApp desde la tienda, queda acá. Cuando lo cobrás, tocá “Registrar venta”.
      </p>

      {pendientes?.length === 0 && <p className="bg-white p-10 text-center text-gris">No hay pedidos pendientes.</p>}
      <ul className="flex flex-col gap-3">
        {(pendientes ?? []).map((p) => (
          <li key={p.id} className="bg-white p-4">
            <Tarjeta p={p} />
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-linea pt-3">
              <Link href={`/panel/ventas/nueva?pedido=${p.id}`} className="boton boton-lleno">Registrar venta</Link>
              <BotonDescartar id={p.id} />
            </div>
          </li>
        ))}
      </ul>

      {(recientes?.length ?? 0) > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-serif text-2xl font-medium">Anteriores</h2>
          <ul className="flex flex-col gap-2">
            {recientes!.map((p) => (
              <li key={p.id} className="bg-white p-4 opacity-70">
                <Tarjeta p={p} />
                <p className="mt-2 text-xs uppercase tracking-wider text-gris">{p.estado}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Tarjeta({ p }: { p: { fecha: string; cliente: string | null; entrega: string | null; direccion: string | null; nota: string | null; items: unknown; total: number } }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm text-gris">
          {fechaHora(p.fecha)} · <span className="text-tinta">{p.cliente || "Sin nombre"}</span> · {p.entrega}
          {p.direccion && ` — ${p.direccion}`}
        </p>
        <p className="mt-1">{(p.items as Item[]).map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}</p>
        {p.nota && <p className="mt-1 text-sm text-gris">“{p.nota}”</p>}
      </div>
      <p className="text-lg font-medium">{pesos(Number(p.total))}</p>
    </div>
  );
}
