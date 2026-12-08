import Link from "next/link";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { CANALES, diaAR, mesActual, mesAnterior, nombreCanal, nombreMes, pesos, rangoMes, ZONA } from "@/lib/panel/formato";
import { BarrasDias, BarrasHorizontales } from "@/components/panel/Graficos";

type Venta = {
  fecha: string;
  canal: string;
  total: number;
  venta_items: { codigo: string; nombre: string; cantidad: number; costo_unitario: number | null }[];
};

const resumen = (ventas: Venta[]) => {
  const facturado = ventas.reduce((s, v) => s + Number(v.total), 0);
  const costo = ventas.reduce((s, v) => s + v.venta_items.reduce((c, i) => c + Number(i.costo_unitario ?? 0) * i.cantidad, 0), 0);
  return {
    facturado,
    ganancia: facturado - costo,
    ventas: ventas.length,
    ticket: ventas.length ? facturado / ventas.length : 0,
    unidades: ventas.reduce((s, v) => s + v.venta_items.reduce((c, i) => c + i.cantidad, 0), 0),
  };
};

export default async function Dashboard() {
  const mes = mesActual();
  const anterior = mesAnterior(mes);
  const hoy = diaAR(new Date());
  const diaDelMes = Number(hoy.slice(8, 10));

  // Desde el inicio del mes anterior o hace 30 días, lo que sea antes
  const hace30 = new Date(Date.now() - 29 * 864e5);
  const desde = new Date(Math.min(new Date(rangoMes(anterior).desde).getTime(), new Date(`${diaAR(hace30)}T00:00:00-03:00`).getTime()));

  const sb = await supabaseServidor();
  const [{ data: ventasData }, { data: stockBajo }, { count: pedidos }, { data: productos }] = await Promise.all([
    sb
      .from("ventas")
      .select("fecha, canal, total, venta_items(codigo, nombre, cantidad, costo_unitario)")
      .neq("estado", "anulada")
      .gte("fecha", desde.toISOString())
      .order("fecha"),
    sb.from("productos").select("id, codigo, nombre, stock").eq("activo", true).lte("stock", 1).order("stock").order("codigo").limit(8),
    sb.from("pedidos").select("id", { count: "exact", head: true }).eq("entregado", false).neq("estado", "descartado"),
    sb.from("productos").select("id, producto_fotos(id)").eq("activo", true),
  ]);

  const ventas = (ventasData ?? []) as Venta[];
  const delMes = ventas.filter((v) => diaAR(v.fecha).startsWith(mes));
  // Comparación justa: el mes anterior hasta el mismo día
  const anteriorMismoPeriodo = ventas.filter((v) => {
    const d = diaAR(v.fecha);
    return d.startsWith(anterior) && Number(d.slice(8, 10)) <= diaDelMes;
  });
  const deHoy = ventas.filter((v) => diaAR(v.fecha) === hoy);

  const r = resumen(delMes);
  const ra = resumen(anteriorMismoPeriodo);
  const rh = resumen(deHoy);
  const sinFoto = (productos ?? []).filter((p) => (p.producto_fotos as unknown[]).length === 0).length;

  // Últimos 30 días
  const etiqueta = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, day: "numeric", month: "short" });
  const dias = Array.from({ length: 30 }, (_, i) => {
    const fecha = new Date(Date.now() - (29 - i) * 864e5);
    const dia = diaAR(fecha);
    const delDia = ventas.filter((v) => diaAR(v.fecha) === dia);
    return { dia, etiqueta: etiqueta.format(fecha), total: delDia.reduce((s, v) => s + Number(v.total), 0), ventas: delDia.length };
  });

  const porCanal = CANALES.map((c) => {
    const vs = delMes.filter((v) => v.canal === c.valor);
    return { nombre: nombreCanal(c.valor), valor: vs.reduce((s, v) => s + Number(v.total), 0), detalle: `${vs.length} ${vs.length === 1 ? "venta" : "ventas"}` };
  })
    .filter((c) => c.valor > 0)
    .sort((a, b) => b.valor - a.valor);

  const unidadesPorProducto = new Map<string, { nombre: string; valor: number }>();
  delMes.forEach((v) =>
    v.venta_items.forEach((i) => {
      const x = unidadesPorProducto.get(i.codigo) ?? { nombre: i.nombre, valor: 0 };
      x.valor += i.cantidad;
      unidadesPorProducto.set(i.codigo, x);
    })
  );
  const top = [...unidadesPorProducto.values()].sort((a, b) => b.valor - a.valor).slice(0, 5);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="etiqueta text-dorado capitalize">{nombreMes(mes)}</p>
          <h1 className="font-serif text-4xl font-medium">Resumen</h1>
        </div>
        <Link href="/panel/ventas/nueva" className="boton boton-lleno">Nueva venta</Link>
      </div>

      {/* Avisos */}
      {((pedidos ?? 0) > 0 || sinFoto > 0) && (
        <div className="mb-6 flex flex-wrap gap-3 text-sm">
          {(pedidos ?? 0) > 0 && (
            <Link href="/panel/pedidos" className="flex items-center gap-2 border border-dorado-claro bg-[#fbf4e6] px-4 py-3 hover:bg-[#f7ecd6]">
              <strong className="font-medium">{pedidos}</strong> {pedidos === 1 ? "pedido de la web por entregar" : "pedidos de la web por entregar"} →
            </Link>
          )}
          {sinFoto > 0 && (
            <Link href="/panel/productos" className="flex items-center gap-2 border border-linea bg-white px-4 py-3 hover:bg-fondo">
              <strong className="font-medium">{sinFoto}</strong> productos sin foto →
            </Link>
          )}
        </div>
      )}

      {/* Números del mes */}
      <section aria-label="Números del mes" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile titulo="Facturado" valor={pesos(r.facturado)} actual={r.facturado} previo={ra.facturado} />
        <Tile titulo="Ganancia" valor={pesos(r.ganancia)} actual={r.ganancia} previo={ra.ganancia} nota={r.facturado ? `${Math.round((r.ganancia / r.facturado) * 100)}% de lo facturado` : undefined} />
        <Tile titulo="Ventas" valor={String(r.ventas)} actual={r.ventas} previo={ra.ventas} nota={`${r.unidades} piezas`} />
        <Tile titulo="Ticket promedio" valor={pesos(r.ticket)} actual={r.ticket} previo={ra.ticket} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <section className="bg-white p-5" aria-labelledby="t-dias">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="t-dias" className="font-medium">Facturación por día · últimos 30 días</h2>
            <p className="text-sm text-gris">Hoy: <span className="font-medium text-tinta">{pesos(rh.facturado)}</span> ({rh.ventas} {rh.ventas === 1 ? "venta" : "ventas"})</p>
          </div>
          <BarrasDias datos={dias} />
        </section>

        <section className="bg-white p-5" aria-labelledby="t-stock">
          <h2 id="t-stock" className="mb-3 font-medium">Reponer</h2>
          {(stockBajo ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-gris">Todo con stock.</p>
          ) : (
            <ul className="divide-y divide-linea text-sm">
              {stockBajo!.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/panel/productos/${p.id}`} className="min-w-0 truncate hover:text-dorado">{p.nombre}</Link>
                  <span className={`shrink-0 px-2 py-0.5 text-xs font-medium ${p.stock === 0 ? "bg-[#fbe9e7] text-[#9c0006]" : "bg-[#fce8b2] text-[#7f6000]"}`}>
                    {p.stock === 0 ? "Agotado" : "Queda 1"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white p-5" aria-labelledby="t-top">
          <h2 id="t-top" className="mb-4 font-medium">Más vendidos del mes</h2>
          <BarrasHorizontales datos={top} formato="unidades" />
        </section>

        <section className="bg-white p-5" aria-labelledby="t-canal">
          <h2 id="t-canal" className="mb-4 font-medium">Por canal</h2>
          <BarrasHorizontales datos={porCanal} />
        </section>
      </div>
    </>
  );
}

function Tile({ titulo, valor, actual, previo, nota }: { titulo: string; valor: string; actual: number; previo: number; nota?: string }) {
  const cambio = previo > 0 ? Math.round(((actual - previo) / previo) * 100) : null;
  return (
    <div className="flex flex-col gap-1 bg-white p-4">
      <p className="text-sm text-gris">{titulo}</p>
      <p className="text-2xl font-medium tabular-nums sm:text-[28px]">{valor}</p>
      {cambio !== null ? (
        <p className="text-xs text-tinta-suave">
          <span aria-hidden="true">{cambio > 0 ? "▲" : cambio < 0 ? "▼" : "="}</span> {cambio > 0 ? "+" : ""}
          {cambio}% vs. mismo período del mes pasado
        </p>
      ) : (
        <p className="text-xs text-gris">Sin datos del mes pasado</p>
      )}
      {nota && <p className="text-xs text-gris">{nota}</p>}
    </div>
  );
}
