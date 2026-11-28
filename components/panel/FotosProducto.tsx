"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/navegador";
import { BUCKET_FOTOS } from "@/lib/supabase/config";
import { borrarFoto, guardarFoto, hacerPrincipal } from "@/app/panel/acciones";

const LADO_MAX = 1600; // px
const CALIDAD = 0.85;

/** Achica y pasa a WebP en el navegador: una foto de celular de 4 MB queda en ~200 KB */
async function comprimir(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return new Promise((ok, mal) =>
    canvas.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo procesar la imagen"))), "image/webp", CALIDAD)
  );
}

export function FotosProducto({
  productoId,
  carpeta,
  fotos,
}: {
  productoId: string;
  carpeta: string;
  fotos: { id: string; url: string }[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState<{ hechas: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [ocupado, iniciar] = useTransition();
  const [aBorrar, setABorrar] = useState<string | null>(null);

  const subir = async (lista: FileList | null) => {
    if (!lista?.length) return;
    setError("");
    const archivos = [...lista].filter((f) => f.type.startsWith("image/"));
    setSubiendo({ hechas: 0, total: archivos.length });
    const sb = supabaseNavegador();
    for (const [i, archivo] of archivos.entries()) {
      try {
        const blob = await comprimir(archivo);
        const ruta = `${carpeta}/${crypto.randomUUID()}.webp`;
        const { error: e1 } = await sb.storage.from(BUCKET_FOTOS).upload(ruta, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (e1) throw new Error(e1.message);
        const r = await guardarFoto(productoId, ruta);
        if (!r.ok) throw new Error(r.error);
      } catch (e) {
        setError(`No se pudo subir “${archivo.name}”: ${(e as Error).message}`);
      }
      setSubiendo({ hechas: i + 1, total: archivos.length });
    }
    setSubiendo(null);
    if (input.current) input.current.value = "";
    router.refresh();
  };

  const accion = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Error");
      setABorrar(null);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fotos.map((f, i) => (
          <figure key={f.id} className="flex flex-col gap-2">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`Foto ${i + 1}`} className="aspect-[4/5] w-full object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 bg-tinta px-2 py-1 text-[11px] uppercase tracking-wider text-fondo">Principal</span>}
            </div>
            <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {i > 0 && (
                <button disabled={ocupado} onClick={() => accion(() => hacerPrincipal(productoId, f.id))} className="underline">
                  Hacer principal
                </button>
              )}
              {aBorrar === f.id ? (
                <>
                  <button disabled={ocupado} onClick={() => accion(() => borrarFoto(f.id))} className="font-medium text-[#9c0006] underline">Sí, borrar</button>
                  <button onClick={() => setABorrar(null)} className="underline">No</button>
                </>
              ) : (
                <button onClick={() => setABorrar(f.id)} className="text-gris underline">Borrar</button>
              )}
            </figcaption>
          </figure>
        ))}

        <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-linea text-center text-sm text-gris hover:border-dorado hover:text-dorado">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
          </svg>
          {subiendo ? `Subiendo ${subiendo.hechas}/${subiendo.total}…` : "Agregar fotos"}
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            disabled={Boolean(subiendo)}
            onChange={(e) => subir(e.target.files)}
            className="sr-only"
          />
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-[#9c0006]">{error}</p>}
    </div>
  );
}
