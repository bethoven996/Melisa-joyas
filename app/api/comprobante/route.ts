import { NextResponse } from "next/server";
import { hayBaseDeDatos, BUCKET_COMPROBANTES } from "@/lib/supabase/config";
import { supabaseAdmin } from "@/lib/supabase/admin";

// El cliente sube el comprobante de transferencia desde su link privado (/pedido/<token>).
// Se guarda en un bucket privado: solo el panel lo puede ver.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX = 5 * 1024 * 1024;
const TIPOS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

/** Revisa los primeros bytes: que el archivo sea de verdad lo que dice ser (no un .html o .exe renombrado). */
function firmaValida(b: Uint8Array, tipo: string) {
  const ascii = (desde: number, largo: number) => String.fromCharCode(...b.slice(desde, desde + largo));
  switch (tipo) {
    case "image/jpeg":
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/png":
      return b[0] === 0x89 && ascii(1, 3) === "PNG";
    case "image/webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
    case "image/heic":
    case "image/heif":
      return ascii(4, 4) === "ftyp";
    case "application/pdf":
      return ascii(0, 5) === "%PDF-";
    default:
      return false;
  }
}

export async function POST(req: Request) {
  if (!hayBaseDeDatos || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "La tienda todavía no está conectada" }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "No llegó el archivo" }, { status: 400 });
  }

  const token = String(form.get("token") ?? "");
  const archivo = form.get("archivo");
  if (!UUID.test(token)) return NextResponse.json({ error: "Link inválido" }, { status: 400 });
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json({ error: "Elegí una foto o PDF del comprobante" }, { status: 400 });
  }
  if (archivo.size > MAX) return NextResponse.json({ error: "El archivo pesa más de 5 MB" }, { status: 400 });
  const ext = TIPOS[archivo.type];
  if (!ext) return NextResponse.json({ error: "Tiene que ser una foto (JPG, PNG) o un PDF" }, { status: 400 });
  if (!firmaValida(new Uint8Array(await archivo.slice(0, 16).arrayBuffer()), archivo.type)) {
    return NextResponse.json({ error: "El archivo no parece una foto o un PDF válido" }, { status: 400 });
  }

  const sb = supabaseAdmin();
  const { data: pedido } = await sb
    .from("pedidos")
    .select("id, estado, comprobante")
    .eq("token", token)
    .maybeSingle();
  if (!pedido || pedido.estado === "descartado") {
    return NextResponse.json({ error: "No encontramos el pedido" }, { status: 404 });
  }

  const ruta = `${pedido.id}/${Date.now()}.${ext}`;
  const { error: e1 } = await sb.storage
    .from(BUCKET_COMPROBANTES)
    .upload(ruta, archivo, { contentType: archivo.type, upsert: false });
  if (e1) return NextResponse.json({ error: "No se pudo subir. Probá de nuevo." }, { status: 500 });

  const { error: e2 } = await sb
    .from("pedidos")
    .update({ comprobante: ruta, comprobante_en: new Date().toISOString() })
    .eq("id", pedido.id);
  if (e2) {
    await sb.storage.from(BUCKET_COMPROBANTES).remove([ruta]);
    return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo." }, { status: 500 });
  }

  // Si ya había uno, se reemplaza
  if (pedido.comprobante) await sb.storage.from(BUCKET_COMPROBANTES).remove([pedido.comprobante]);

  return NextResponse.json({ ok: true });
}
