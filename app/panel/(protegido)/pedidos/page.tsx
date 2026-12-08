import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { BUCKET_COMPROBANTES } from "@/lib/supabase/config";
import { fechaHora, pesos } from "@/lib/panel/formato";
import { AccionesPedido } from "@/components/panel/AccionesPedido";

export const metadata: Metadata = { title: "Pedidos" };

type Item = { codigo: string; nombre: string; cantidad: number; precio: number };
type Pedido = {
  id: string;
  fecha: string;
  cliente: string | null;
  entrega: string | null;
  direccion: string | null;
  nota: string | null;
  items: unknown;
  total: number;
  estado: string;
  entregado: boolean;
  entregado_en: string | null;
  comprobante: string | null;
  comprobante_en: string | null;
};

export default async function Pedidos() {
  const sb = await supabaseServidor();
  const [{ data: porEntregar }, { data: entregados }] = await Promise.all([
    sb.from("pedidos").select("*").eq("entregado", false).neq("estado", "descartado").order("fecha", { ascending: false }),
    sb.from("pedidos").select("*").eq("entregado", true).order("entregado_en", { ascending: false }).limit(30),
  ]);

  // Links temporales (1 hora) para ver los comprobantes, que están en un bucket privado
  const todos = [...(porEntregar ?? []), ...(entregados ?? [])] as Pedido[];
  const rutas = todos.flatMap((p) => (p.comprobante ? [p.comprobante] : []));
  const links = new Map<string, string>();
  if (rutas.length) {
    const { data } = await sb.storage.from(BUCKET_COMPROBANTES).createSignedUrls(rutas, 3600);
    data?.forEach((d) => d.path && d.signedUrl && links.set(d.path, d.signedUrl));
  }

  return (
    <>
      <h1 className="font-serif text-4xl font-medium">Pedidos de la web</h1>
      <p className="mb-6 mt-2 text-sm text-tinta-suave">
        Cada pedido que llega por WhatsApp desde la tienda queda acá. Cuando lo cobrás, tocá “Registrar venta”;
        cuando lo entregás, tildá “Entregado”.
      </p>

      <h2 className="mb-3 font-serif text-2xl font-medium">Por entregar ({porEntregar?.length ?? 0})</h2>
      {porEntregar?.length === 0 && <p className="bg-white p-10 text-center text-gris">No hay pedidos por entregar.</p>}
      <ul className="flex flex-col gap-3">
        {((porEntregar ?? []) as Pedido[]).map((p) => (
          <li key={p.id} className="bg-white p-4">
            <Tarjeta p={p} link={p.comprobante ? links.get(p.comprobante) : undefined} />
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-linea pt-3">
              {p.estado === "pendiente" ? (
                <Link href={`/panel/ventas/nueva?pedido=${p.id}`} className="boton boton-lleno">Registrar venta</Link>
              ) : (
                <span className="text-sm text-[#2d6a3a]">✓ Venta registrada</span>
              )}
              <AccionesPedido id={p.id} entregado={false} />
            </div>
          </li>
        ))}
      </ul>

      {(entregados?.length ?? 0) > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-serif text-2xl font-medium">Entregados</h2>
          <ul className="flex flex-col gap-2">
            {(entregados as Pedido[]).map((p) => (
              <li key={p.id} className="bg-white p-4">
                <div className="opacity-70">
                  <Tarjeta p={p} link={p.comprobante ? links.get(p.comprobante) : undefined} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-linea pt-3">
                  <span className="text-sm text-gris">
                    Entregado {p.entregado_en ? fechaHora(p.entregado_en) : ""}
                    {p.estado === "pendiente" && " · sin venta registrada"}
                  </span>
                  <AccionesPedido id={p.id} entregado />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Tarjeta({ p, link }: { p: Pedido; link?: string }) {
  const esPdf = p.comprobante?.endsWith(".pdf");
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gris">
          {fechaHora(p.fecha)} · <span className="text-tinta">{p.cliente || "Sin nombre"}</span> · {p.entrega}
          {p.direccion && ` — ${p.direccion}`}
        </p>
        <p className="mt-1">{(p.items as Item[]).map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}</p>
        {p.nota && <p className="mt-1 text-sm text-gris">“{p.nota}”</p>}
        <p className="mt-2 text-sm">
          {p.comprobante ? (
            <span className="text-[#2d6a3a]">✓ Comprobante recibido {p.comprobante_en ? fechaHora(p.comprobante_en) : ""}</span>
          ) : (
            <span className="text-gris">Sin comprobante</span>
          )}
        </p>
      </div>
      <div className="flex items-start gap-4">
        {p.comprobante && link && (
          <a href={link} target="_blank" rel="noopener" className="block shrink-0" title="Ver comprobante">
            {esPdf ? (
              <span className="flex h-20 w-16 items-center justify-center border border-linea text-xs text-gris">PDF ↗</span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={link} alt="Comprobante" className="h-20 w-16 border border-linea object-cover" />
            )}
          </a>
        )}
        <p className="text-lg font-medium">{pesos(Number(p.total))}</p>
      </div>
    </div>
  );
}
