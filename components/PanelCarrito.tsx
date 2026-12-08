"use client";

import { useEffect, useState } from "react";
import { tienda } from "@/lib/config";
import { precio } from "@/lib/productos";
import { linkWhatsApp, mensajePedido } from "@/lib/whatsapp";
import { useCarrito } from "./Carrito";
import { IconoCerrar, IconoWhatsApp } from "./Iconos";
import { prepararComprobante } from "./SubirComprobante";

export function PanelCarrito() {
  const { items, total, abierto, cerrar, cambiarCantidad, quitar, vaciar } = useCarrito();
  const [nombre, setNombre] = useState("");
  const [entrega, setEntrega] = useState(tienda.entregas[0]);
  const [direccion, setDireccion] = useState("");
  const [nota, setNota] = useState("");
  // Después de mandar: mensaje de confirmación + link para subir el comprobante
  const [enviado, setEnviado] = useState<{ texto: string; link: string | null } | null>(null);
  const [comprobante, setComprobante] = useState<File | null>(null);
  const [subida, setSubida] = useState<"no" | "subiendo" | "ok" | "error">("no");

  const cerrarTodo = () => {
    setEnviado(null);
    cerrar();
  };

  const pideDireccion = entrega !== tienda.entregas[0];
  const listo = items.length > 0 && nombre.trim() && (!pideDireccion || direccion.trim());

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setEnviado(null);
      cerrar();
    };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [abierto, cerrar]);

  const enviar = () => {
    // Link privado del pedido para subir el comprobante de transferencia
    const token = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "";
    const link = token ? `${window.location.origin}/pedido/${token}` : null;
    const texto = mensajePedido(items, { nombre, entrega, direccion, nota, linkComprobante: link ?? undefined });
    // Primero WhatsApp (si se abre después de esperar, el navegador lo bloquea como popup)
    window.open(linkWhatsApp(texto), "_blank", "noopener");
    const archivo = comprobante;
    // Y queda registrado como pedido pendiente en el panel (+ el comprobante si lo adjuntó)
    const guardar = fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        token,
        cliente: nombre,
        entrega,
        direccion: pideDireccion ? direccion : "",
        nota,
        items: items.map((i) => ({ codigo: i.codigo, cantidad: i.cantidad })),
      }),
    });
    setEnviado({ texto, link });
    setSubida(archivo && token ? "subiendo" : "no");
    setComprobante(null);
    vaciar();

    (async () => {
      try {
        const r = await guardar;
        if (!archivo || !token) return;
        if (!r.ok) throw new Error();
        const datos = new FormData();
        datos.append("token", token);
        datos.append("archivo", await prepararComprobante(archivo));
        const r2 = await fetch("/api/comprobante", { method: "POST", body: datos });
        setSubida(r2.ok ? "ok" : "error");
      } catch {
        if (archivo) setSubida("error");
      }
    })();
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${abierto ? "" : "pointer-events-none"}`}
      aria-hidden={!abierto}
    >
      <div
        onClick={cerrarTodo}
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
          <button onClick={cerrarTodo} aria-label="Cerrar carrito" className="flex h-11 w-11 items-center justify-center">
            <IconoCerrar size={22} />
          </button>
        </div>

        {enviado ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="font-serif text-3xl">¡Pedido enviado!</p>
            <p className="text-tinta-suave">Terminá de mandarlo en WhatsApp. Ahí coordinamos el pago y la entrega.</p>
            {subida === "subiendo" && <p className="text-sm text-tinta-suave">Subiendo tu comprobante…</p>}
            {subida === "ok" && (
              <p className="border border-[#9cc9a4] bg-[#eef7ef] px-4 py-3 text-sm text-[#2d6a3a]">✓ Recibimos tu comprobante</p>
            )}
            {subida === "error" && enviado.link && (
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-[#9c0006]">No se pudo subir el comprobante. Probá de nuevo desde acá:</p>
                <a href={enviado.link} className="boton boton-lleno">Subir comprobante</a>
              </div>
            )}
            {subida === "no" && enviado.link && (
              <div className="mt-2 flex flex-col items-center gap-3 border-t border-linea pt-5">
                <p className="text-sm text-tinta-suave">
                  ¿Pagás por transferencia? Cuando la hagas, subí el comprobante acá. El link también quedó en tu mensaje.
                </p>
                <a href={enviado.link} className="boton boton-lleno">
                  Subir comprobante
                </a>
              </div>
            )}
            <a href={linkWhatsApp(enviado.texto)} target="_blank" rel="noopener" className="text-sm text-gris underline">
              ¿No se abrió WhatsApp? Tocá acá
            </a>
            <button onClick={cerrarTodo} className="boton boton-borde">
              Seguir mirando
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-tinta-suave">
            <p>Todavía no agregaste nada.</p>
            <button onClick={cerrarTodo} className="boton boton-borde">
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

              <div className="flex flex-col gap-1 text-[13px]">
                Comprobante de transferencia (opcional)
                <label className="flex h-11 cursor-pointer items-center justify-between gap-3 border border-dashed border-tinta/40 bg-white px-3 text-sm hover:border-tinta">
                  <span className={`truncate ${comprobante ? "" : "text-gris"}`}>
                    {comprobante ? comprobante.name : "Adjuntar foto, captura o PDF"}
                  </span>
                  <span className="shrink-0 text-dorado underline">{comprobante ? "Cambiar" : "Elegir"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => setComprobante(e.target.files?.[0] ?? null)}
                  />
                </label>
                {comprobante ? (
                  <button onClick={() => setComprobante(null)} className="self-start text-xs text-gris underline">
                    Quitar comprobante
                  </button>
                ) : (
                  <span className="text-xs text-gris">¿Todavía no transferiste? Lo podés subir después con el link que te queda en WhatsApp.</span>
                )}
              </div>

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
