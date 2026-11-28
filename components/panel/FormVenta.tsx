"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { registrarVenta } from "@/app/panel/acciones";
import { CANALES, MEDIOS_PAGO, pesos } from "@/lib/panel/formato";

export type ProductoVenta = {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number | null;
  foto?: string;
};
export type PedidoPrevio = { id: string; cliente: string; nota: string; items: { producto_id: string; cantidad: number }[] };

const quitarAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function FormVenta({ productos, pedido }: { productos: ProductoVenta[]; pedido?: PedidoPrevio }) {
  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const inicial = () =>
    (pedido?.items ?? []).filter((i) => porId.has(i.producto_id)).map((i) => ({ id: i.producto_id, cantidad: i.cantidad }));

  const [items, setItems] = useState<{ id: string; cantidad: number }[]>(inicial);
  const [busqueda, setBusqueda] = useState("");
  const [canal, setCanal] = useState<string>(pedido ? "web" : "presencial");
  const [medio, setMedio] = useState<string>("efectivo");
  const [cliente, setCliente] = useState(pedido?.cliente ?? "");
  const [descuento, setDescuento] = useState("");
  const [nota, setNota] = useState(pedido?.nota ?? "");
  const [enviando, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);

  const resultados = useMemo(() => {
    const q = quitarAcentos(busqueda.trim());
    if (!q) return [];
    return productos.filter((p) => quitarAcentos(`${p.nombre} ${p.codigo}`).includes(q)).slice(0, 8);
  }, [busqueda, productos]);

  const subtotal = items.reduce((s, i) => s + (porId.get(i.id)?.precio ?? 0) * i.cantidad, 0);
  const desc = Math.max(0, Math.min(Number(descuento) || 0, subtotal));
  const total = subtotal - desc;

  const agregar = (p: ProductoVenta) => {
    setItems((prev) => {
      const ya = prev.find((i) => i.id === p.id);
      if (ya) return prev.map((i) => (i.id === p.id ? { ...i, cantidad: Math.min(i.cantidad + 1, p.stock ?? 99) } : i));
      return [...prev, { id: p.id, cantidad: 1 }];
    });
    setBusqueda("");
  };
  const cambiar = (id: string, cantidad: number) =>
    setItems((prev) => (cantidad <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, cantidad } : i))));

  const guardar = () =>
    iniciar(async () => {
      setResultado(null);
      const r = await registrarVenta({
        items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })),
        canal,
        medio_pago: medio,
        cliente,
        descuento: desc,
        nota,
        pedido_id: pedido?.id,
      });
      if (r.ok) {
        setResultado({ ok: true, texto: `Venta registrada por ${pesos(total)}.${r.aviso ? " " + r.aviso : ""}` });
        setItems([]);
        setCliente("");
        setDescuento("");
        setNota("");
      } else {
        setResultado({ ok: false, texto: r.error });
      }
    });

  if (resultado?.ok) {
    return (
      <div className="flex flex-col items-center gap-5 bg-white p-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e3efe2] text-2xl text-[#2f6b2c]" aria-hidden="true">✓</span>
        <p className="text-lg">{resultado.texto}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => setResultado(null)} className="boton boton-lleno">Cargar otra venta</button>
          <Link href="/panel/ventas" className="boton boton-borde">Ver ventas</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      {/* Productos */}
      <section className="flex min-w-0 flex-col gap-4 bg-white p-4 sm:p-5" aria-label="Productos de la venta">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Buscar producto
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Nombre o código (ej. tenzadas, AR 001)"
            className="h-12 border border-linea px-3 text-base font-normal"
            autoFocus={!pedido}
          />
        </label>

        {resultados.length > 0 && (
          <ul className="-mt-2 divide-y divide-linea border border-linea">
            {resultados.map((p) => {
              const sinStock = p.stock !== null && p.stock <= 0;
              return (
                <li key={p.id}>
                  <button
                    onClick={() => agregar(p)}
                    disabled={sinStock}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-fondo disabled:opacity-45"
                  >
                    <Miniatura src={p.foto} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{p.nombre}</span>
                      <span className="text-xs text-gris">
                        {p.codigo} · {p.stock === null ? "stock sin dato" : sinStock ? "sin stock" : `stock ${p.stock}`}
                      </span>
                    </span>
                    <span className="font-medium">{pesos(p.precio)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {busqueda && resultados.length === 0 && <p className="text-sm text-gris">No hay productos con “{busqueda}”.</p>}

        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-gris">Buscá y tocá un producto para agregarlo.</p>
        ) : (
          <ul className="divide-y divide-linea">
            {items.map((i) => {
              const p = porId.get(i.id)!;
              return (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <Miniatura src={p.foto} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{p.nombre}</p>
                    <p className="text-xs text-gris">{p.codigo} · {pesos(p.precio)} c/u</p>
                  </div>
                  <div className="flex items-center border border-tinta">
                    <button onClick={() => cambiar(i.id, i.cantidad - 1)} aria-label={`Restar uno de ${p.nombre}`} className="h-10 w-9">−</button>
                    <span className="w-7 text-center">{i.cantidad}</span>
                    <button
                      onClick={() => cambiar(i.id, Math.min(i.cantidad + 1, p.stock ?? 99))}
                      aria-label={`Sumar uno de ${p.nombre}`}
                      disabled={p.stock !== null && i.cantidad >= p.stock}
                      className="h-10 w-9 disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                  <span className="w-20 shrink-0 text-right font-medium">{pesos(p.precio * i.cantidad)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Datos y total */}
      <section className="flex min-w-0 flex-col gap-4 self-start bg-white p-4 sm:p-5" aria-label="Datos de la venta">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">Canal</legend>
          <div className="flex flex-wrap gap-2">
            {CANALES.map((c) => (
              <label key={c.valor} className={`cursor-pointer border px-3 py-2 text-sm ${canal === c.valor ? "border-tinta bg-tinta text-fondo" : "border-linea"}`}>
                <input type="radio" name="canal" value={c.valor} checked={canal === c.valor} onChange={() => setCanal(c.valor)} className="sr-only" />
                {c.nombre}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Medio de pago
          <select value={medio} onChange={(e) => setMedio(e.target.value)} className="h-11 border border-linea bg-white px-3 text-base font-normal">
            {MEDIOS_PAGO.map((m) => <option key={m.valor} value={m.valor}>{m.nombre}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Cliente (opcional)
          <input value={cliente} onChange={(e) => setCliente(e.target.value)} className="h-11 border border-linea px-3 text-base font-normal" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Descuento en $ (opcional)
          <input type="number" inputMode="numeric" min={0} value={descuento} onChange={(e) => setDescuento(e.target.value)} className="h-11 border border-linea px-3 text-base font-normal" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Nota (opcional)
          <input value={nota} onChange={(e) => setNota(e.target.value)} className="h-11 border border-linea px-3 text-base font-normal" />
        </label>

        <dl className="flex flex-col gap-1 border-t border-linea pt-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{pesos(subtotal)}</dd></div>
          {desc > 0 && <div className="flex justify-between text-gris"><dt>Descuento</dt><dd>− {pesos(desc)}</dd></div>}
          <div className="flex justify-between text-xl font-medium"><dt>Total</dt><dd>{pesos(total)}</dd></div>
        </dl>

        {resultado && !resultado.ok && <p role="alert" className="bg-[#fbe9e7] p-3 text-sm text-[#9c0006]">{resultado.texto}</p>}

        <button onClick={guardar} disabled={items.length === 0 || enviando} className="boton boton-lleno w-full">
          {enviando ? "Guardando…" : "Registrar venta"}
        </button>
      </section>
    </div>
  );
}

function Miniatura({ src }: { src?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-11 w-11 shrink-0 object-cover" />
  ) : (
    <span className="h-11 w-11 shrink-0 bg-foto" aria-hidden="true" />
  );
}
