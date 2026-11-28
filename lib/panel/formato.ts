// Etiquetas y fechas del panel (todo en hora de Argentina)
export const ZONA = "America/Argentina/Buenos_Aires";
const OFFSET = "-03:00"; // Argentina no tiene horario de verano

export const CANALES = [
  { valor: "presencial", nombre: "En persona" },
  { valor: "instagram", nombre: "Instagram" },
  { valor: "web", nombre: "Web / WhatsApp" },
  { valor: "feria", nombre: "Feria" },
  { valor: "otro", nombre: "Otro" },
] as const;

export const MEDIOS_PAGO = [
  { valor: "efectivo", nombre: "Efectivo" },
  { valor: "transferencia", nombre: "Transferencia" },
  { valor: "mercadopago", nombre: "Mercado Pago" },
  { valor: "tarjeta", nombre: "Tarjeta" },
  { valor: "otro", nombre: "Otro" },
] as const;

export const nombreCanal = (v: string) => CANALES.find((c) => c.valor === v)?.nombre ?? v;
export const nombreMedio = (v: string | null) => (v ? MEDIOS_PAGO.find((m) => m.valor === v)?.nombre ?? v : "—");

export const pesos = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

export const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** "2026-11" del mes actual en Argentina */
export const mesActual = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit" }).format(new Date());

/** Día "2026-11-14" en Argentina para una fecha ISO */
export const diaAR = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export const mesAnterior = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
};

/** Límites del mes en ISO con la hora de Argentina: [desde, hasta) */
export function rangoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const sig = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return { desde: `${mes}-01T00:00:00${OFFSET}`, hasta: `${sig}-01T00:00:00${OFFSET}` };
}

export const nombreMes = (mes: string) =>
  new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-15T12:00:00Z`));

export const esMesValido = (m: string | undefined): m is string => Boolean(m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m));
