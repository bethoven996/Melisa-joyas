import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { CANALES, esMesValido, fechaHora, mesActual, mesAnterior, nombreCanal, nombreMedio, nombreMes, pesos, rangoMes } from "@/lib/panel/formato";
import { AccionesVenta } from "@/components/panel/AccionesVenta";

export const metadata: Metadata = { title: "Ventas" };

type Props = { searchParams: Promise<{ mes?: string; canal?: string }> };

export default async function Ventas({ searchParams }: Props) {
  const sp = await searchParams;
  const mes = esMesValido(sp.mes) ? sp.mes : mesActual();
  const canal = CANALES.some((c) => c.valor === sp.canal) ? sp.canal : undefined;
  const { desde, hasta } = rangoMes(mes);

  const sb = await supabaseServidor();
  let q = sb
    .from("ventas")
    .select("id, fecha, canal, medio_pago, cliente, descuento, total, estado, nota, venta_items(nombre, codigo, cantidad, precio_unitario, costo_unitario)")
    .gte("fecha", desde)
    .lt("fecha", hasta)
    .order("fecha", { ascending: false });
  if (canal) q = q.eq("canal", canal);
  const { data: ventas, error } = await q;

  const validas = (ventas ?? []).filter((v) => v.estado !== "anulada");
  const facturado = validas.reduce((s, v) => s + Number(v.total), 0);
  const ganancia = validas.reduce(
    (s, v) =>
      s + Number(v.total) - v.venta_items.reduce((c, i) => c + Number(i.costo_unitario ?? 0) * i.cantidad, 0),
    0
  );

  const link = (cambios: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ mes, ...(canal && { canal }) });
    Object.entries(cambios).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    return `/panel/ventas?${p}`;
  };
  const siguiente = (() => {
    const [a, m] = mes.split("-").map(Number);
    return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  })();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-medium">Ventas</h1>
          <div className="mt-2 flex items-center gap-3 text-sm">
            <Link href={link({ mes: mesAnterior(mes) })} aria-label="Mes anterior" className="px-2 py-1 hover:bg-fondo-2">←</Link>
            <span className="min-w-36 text-center font-medium capitalize">{nombreMes(mes)}</span>
            {mes < mesActual() && <Link href={link({ mes: siguiente })} aria-label="Mes siguiente" className="px-2 py-1 hover:bg-fondo-2">→</Link>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/panel/ventas/exportar?mes=${mes}`} className="boton boton-borde">Exportar a Excel</a>
          <Link href="/panel/ventas/nueva" className="boton boton-lleno">Nueva venta</Link>
        </div>
      </div>

      <nav aria-label="Filtrar por canal" className="mb-5 flex flex-wrap gap-2 text-sm">
        <Link href={link({ canal: undefined })} className={`border px-3 py-1.5 ${!canal ? "border-tinta bg-tinta text-fondo" : "border-linea bg-white"}`}>Todos</Link>
        {CANALES.map((c) => (
          <Link key={c.valor} href={link({ canal: c.valor })} className={`border px-3 py-1.5 ${canal === c.valor ? "border-tinta bg-tinta text-fondo" : "border-linea bg-white"}`}>
            {c.nombre}
          </Link>
        ))}
      </nav>

      <dl className="mb-6 grid grid-cols-3 gap-3 text-sm">
        <div className="bg-white p-4"><dt className="text-gris">Ventas</dt><dd className="text-2xl font-medium">{validas.length}</dd></div>
        <div className="bg-white p-4"><dt className="text-gris">Facturado</dt><dd className="text-2xl font-medium">{pesos(facturado)}</dd></div>
        <div className="bg-white p-4"><dt className="text-gris">Ganancia</dt><dd className="text-2xl font-medium">{pesos(ganancia)}</dd></div>
      </dl>

      {error && <p className="text-[#9c0006]">No se pudieron cargar las ventas: {error.message}</p>}
      {ventas?.length === 0 && <p className="bg-white p-10 text-center text-gris">No hay ventas en este período.</p>}

      <ul className="flex flex-col gap-3">
        {(ventas ?? []).map((v) => (
          <li key={v.id} className={`bg-white p-4 ${v.estado === "anulada" ? "opacity-55" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-gris">
                  {fechaHora(v.fecha)} · {nombreCanal(v.canal)} · {nombreMedio(v.medio_pago)}
                  {v.cliente && <> · <span className="text-tinta">{v.cliente}</span></>}
                </p>
                <p className="mt-1">
                  {v.venta_items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}
                </p>
                {v.nota && <p className="mt-1 text-sm text-gris">“{v.nota}”</p>}
              </div>
              <div className="text-right">
                <p className={`text-lg font-medium ${v.estado === "anulada" ? "line-through" : ""}`}>{pesos(Number(v.total))}</p>
                {Number(v.descuento) > 0 && <p className="text-xs text-gris">desc. {pesos(Number(v.descuento))}</p>}
                <Estado estado={v.estado} />
              </div>
            </div>
            {v.estado !== "anulada" && <AccionesVenta id={v.id} estado={v.estado} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function Estado({ estado }: { estado: string }) {
  const estilos: Record<string, string> = {
    pagada: "bg-[#fce8b2] text-[#7f6000]",
    entregada: "bg-[#e3efe2] text-[#2f6b2c]",
    anulada: "bg-[#eee] text-gris",
  };
  return <span className={`mt-1 inline-block px-2 py-0.5 text-xs capitalize ${estilos[estado] ?? ""}`}>{estado}</span>;
}
