import type { Metadata } from "next";
import Link from "next/link";
import { tienda } from "@/lib/config";
import { precio } from "@/lib/productos";
import { hayBaseDeDatos } from "@/lib/supabase/config";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SubirComprobante } from "@/components/SubirComprobante";

// Página privada del cliente (link que va en su mensaje de WhatsApp) para subir el comprobante.
export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Item = { codigo: string; nombre: string; cantidad: number; precio: number };

async function buscar(token: string) {
  if (!UUID.test(token) || !hayBaseDeDatos || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const { data } = await supabaseAdmin()
    .from("pedidos")
    .select("fecha, cliente, items, total, estado, comprobante, entregado")
    .eq("token", token)
    .maybeSingle();
  return data && data.estado !== "descartado" ? data : null;
}

export default async function Pedido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await buscar(token);

  if (!p) {
    return (
      <section className="mx-auto max-w-[560px] px-6 py-20 text-center">
        <h1 className="font-serif text-3xl">No encontramos el pedido</h1>
        <p className="mt-3 text-tinta-suave">
          Si lo acabás de mandar, esperá unos segundos y recargá la página. Si sigue sin aparecer, escribinos por WhatsApp.
        </p>
        <Link href="/" className="boton boton-borde mt-8 inline-flex">Volver a la tienda</Link>
      </section>
    );
  }

  const t = tienda.transferencia;
  const items = p.items as Item[];

  return (
    <section className="mx-auto max-w-[620px] px-6 py-14">
      <p className="text-xs uppercase tracking-[0.2em] text-dorado">Tu pedido</p>
      <h1 className="mt-2 font-serif text-4xl">¡Gracias{p.cliente ? `, ${p.cliente.split(" ")[0]}` : ""}!</h1>

      <ul className="mt-8 divide-y divide-linea border-y border-linea">
        {items.map((i) => (
          <li key={i.codigo} className="flex justify-between gap-4 py-3">
            <span>{i.cantidad} × {i.nombre}</span>
            <span>{precio(i.precio * i.cantidad)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between text-lg">
        <span>Total</span>
        <strong className="font-medium">{precio(Number(p.total))}</strong>
      </p>

      {t.alias && (
        <div className="mt-8 bg-white p-5">
          <h2 className="font-serif text-xl">Datos para transferir</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-gris">Alias</dt><dd className="font-medium">{t.alias}</dd>
            {t.cbu && (<><dt className="text-gris">CBU/CVU</dt><dd className="break-all">{t.cbu}</dd></>)}
            {t.titular && (<><dt className="text-gris">Titular</dt><dd>{t.titular}</dd></>)}
            {t.banco && (<><dt className="text-gris">Banco</dt><dd>{t.banco}</dd></>)}
          </dl>
        </div>
      )}

      <div className="mt-8">
        <h2 className="mb-3 font-serif text-xl">Comprobante de transferencia</h2>
        {p.comprobante && (
          <p className="mb-3 text-sm text-[#2d6a3a]">✓ Ya recibimos tu comprobante. Si te equivocaste, podés cambiarlo.</p>
        )}
        <SubirComprobante token={token} yaTiene={Boolean(p.comprobante)} />
      </div>
    </section>
  );
}
