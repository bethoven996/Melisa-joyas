import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Compara el secreto compartido con Apps Script sin filtrar información por el tiempo de respuesta. */
export function secretoValido(recibido: string | null | undefined) {
  const esperado = process.env.PLANILLA_SECRETO ?? "";
  if (!esperado || !recibido) return false;
  const a = Buffer.from(recibido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}
