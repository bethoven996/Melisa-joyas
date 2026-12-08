import { tienda } from "./config";
import { precio } from "./productos";

export type ItemCarrito = {
  codigo: string;
  nombre: string;
  precio: number;
  cantidad: number;
};

export type DatosCliente = {
  nombre: string;
  entrega: string;
  direccion: string;
  nota: string;
  /** Link privado para subir el comprobante de transferencia */
  linkComprobante?: string;
};

export const linkWhatsApp = (texto: string) =>
  `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;

export function mensajePedido(items: ItemCarrito[], cliente: DatosCliente) {
  const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const lineas = items.map(
    (i) => `• ${i.cantidad} x ${i.nombre} (${i.codigo}) — ${precio(i.precio * i.cantidad)}`
  );

  return [
    `¡Hola! Quiero hacer este pedido:`,
    ``,
    ...lineas,
    ``,
    `*Total: ${precio(total)}*`,
    ``,
    `Nombre: ${cliente.nombre}`,
    `Entrega: ${cliente.entrega}`,
    cliente.direccion ? `Dirección: ${cliente.direccion}` : null,
    cliente.nota ? `Nota: ${cliente.nota}` : null,
    cliente.linkComprobante ? `` : null,
    cliente.linkComprobante ? `Comprobante de transferencia: ${cliente.linkComprobante}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export const mensajeConsulta = (nombreProducto?: string, codigo?: string) =>
  nombreProducto
    ? `¡Hola! Quería consultar por ${nombreProducto} (${codigo}).`
    : `¡Hola! Quería hacer una consulta.`;
