"use client";

import { useEffect, useState } from "react";
import { tienda } from "@/lib/config";
import { precio } from "@/lib/productos";
import { linkWhatsApp, mensajePedido } from "@/lib/whatsapp";
import { useCarrito } from "./Carrito";
import { IconoCerrar, IconoWhatsApp } from "./Iconos";

export function PanelCarrito() {
  const { items, total, abierto, cerrar, cambiarCantidad, quitar, vaciar } = useCarrito();
  const [nombre, setNombre] = useState("");
  const [entrega, setEntrega] = useState(tienda.entregas[0]);
  const [direccion, setDireccion] = useState("");
  const [nota, setNota] = useState("");

  const pideDireccion = entrega !== tienda.entregas[0];
  const listo = items.length > 0 && nombre.trim() && (!pideDireccion || direccion.trim());

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [abierto, cerrar]);

  const enviar = () => {
    const texto = mensajePedido(items, { nombre, entrega, direccion, nota });
    // Primero WhatsApp (si se abre después de esperar, el navegador lo bloquea como popup)
    window.open(linkWhatsApp(texto), "_blank", "noopener");
    // Y queda registrado como pedido pendiente en el panel
    fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        cliente: nombre,
        entrega,
        direccion: pideDireccion ? direccion : "",
        nota,
        items: items.map((i) => ({ codigo: i.codigo, cantidad: i.cantidad })),
      }),
    }).catch(() => {});
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${abierto ? "" : "pointer-events-none"}`}
      aria-hidden={!abierto}
    >
      <div
        onClick={cerrar}
        className={`absolute inset-0 bg-tinta/40 transition-opacity ${abierto ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-fondo transition-[transform,visibility] duration-300 ${
          abierto ? "visible translate-x-0 shadow-2xl" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-linea px-6 py-5">
          <h2 className="font-serif text-2xl font-medium">Tu pedido</h2>
          <button onClick={cerrar} aria-label="Cerrar carrito" className="flex h-11 w-11 items-center justify-center">
            <IconoCerrar size={22} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-tinta-suave">
            <p>Todavía no agregaste nada.</p>
            <button onClick={cerrar} className="boton boton-borde">
              Seguir mirando
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-linea overflow-y-auto px-6">
              {items.map((i) => (
                <li key={i.codigo} className="flex flex-col gap-2 py-4">
                  <div className="flex justify-between gap-4">
                    <span>{i.nombre}</span>
                    <span className="font-medium">{precio(i.precio * i.cantidad)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center border border-tinta">
                      <button
                        aria-label={`Restar uno de ${i.nombre}`}
                        onClick={() => cambiarCantidad(i.codigo, i.cantidad - 1)}
                        className="h-9 w-9"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm">{i.cantidad}</span>
                      <button
                        aria-label={`Sumar uno de ${i.nombre}`}
                        onClick={() => cambiarCantidad(i.codigo, i.cantidad + 1)}
                        className="h-9 w-9"
                      >
                        +
                      </button>
                    </div>
                    <button onClick={() => quitar(i.codigo)} className="text-[13px] text-gris underline">
                      Quitar
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3 border-t border-linea px-6 py-5">
              <div className="flex justify-between text-lg">
                <span>Total</span>
                <strong className="font-medium">{precio(total)}</strong>
              </div>

              <label className="flex flex-col gap-1 text-[13px]">
                Tu nombre
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="h-11 border border-linea bg-white px-3 text-base"
                  autoComplete="name"
                />
              </label>
              <label className="flex flex-col gap-1 text-[13px]">
                Entrega
                <select
                  value={entrega}
                  onChange={(e) => setEntrega(e.target.value)}
                  className="h-11 border border-linea bg-white px-3 text-base"
                >
                  {tienda.entregas.map((op) => (
                    <option key={op}>{op}</option>
                  ))}
                </select>
              </label>
              {pideDireccion && (
                <label className="flex flex-col gap-1 text-[13px]">
                  Dirección y ciudad
                  <input
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    className="h-11 border border-linea bg-white px-3 text-base"
                    autoComplete="street-address"
                  />
                </label>
              )}
              <label className="flex flex-col gap-1 text-[13px]">
                Nota (opcional)
                <input
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Es para regalo, otro color, etc."
                  className="h-11 border border-linea bg-white px-3 text-base"
                />
              </label>

              <button onClick={enviar} disabled={!listo} className="boton boton-lleno mt-1 w-full">
                <IconoWhatsApp size={20} /> Enviar pedido por WhatsApp
              </button>
              <p className="text-center text-xs text-gris">
                Se abre WhatsApp con tu pedido escrito. Ahí coordinamos el pago y la entrega.
              </p>
              <button onClick={vaciar} className="text-xs text-gris underline">
                Vaciar carrito
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
