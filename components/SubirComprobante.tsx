"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX = 5 * 1024 * 1024;
const LADO = 1800; // las fotos se achican a este tamaño (los números siguen legibles)

/** Achica fotos grandes en el navegador. Si no se puede (PDF, HEIC en Chrome), manda el original. */
export async function prepararComprobante(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/") || archivo.size < 700 * 1024) return archivo;
  try {
    const img = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    return blob ? new File([blob], "comprobante.jpg", { type: "image/jpeg" }) : archivo;
  } catch {
    return archivo;
  }
}

export function SubirComprobante({ token, yaTiene }: { token: string; yaTiene: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<"listo" | "subiendo" | "ok">("listo");
  const [error, setError] = useState("");

  const subir = async (original: File | undefined) => {
    if (!original) return;
    setError("");
    setEstado("subiendo");
    try {
      const archivo = await prepararComprobante(original);
      if (archivo.size > MAX) throw new Error("El archivo pesa más de 5 MB. Probá con una captura de pantalla.");
      const datos = new FormData();
      datos.append("token", token);
      datos.append("archivo", archivo);
      const r = await fetch("/api/comprobante", { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "No se pudo subir. Probá de nuevo.");
      setEstado("ok");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setEstado("listo");
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => subir(e.target.files?.[0])}
      />
      {estado === "ok" ? (
        <p className="border border-[#9cc9a4] bg-[#eef7ef] px-4 py-3 text-[#2d6a3a]">
          ✓ ¡Recibimos tu comprobante! Gracias.
        </p>
      ) : (
        <button
          onClick={() => input.current?.click()}
          disabled={estado === "subiendo"}
          className={yaTiene ? "boton boton-borde" : "boton boton-lleno"}
        >
          {estado === "subiendo" ? "Subiendo…" : yaTiene ? "Cambiar comprobante" : "Subir comprobante"}
        </button>
      )}
      <p className="text-xs text-gris">Foto, captura de pantalla o PDF de la transferencia (hasta 5 MB).</p>
      {error && <p className="text-sm text-[#9c0006]">{error}</p>}
    </div>
  );
}
