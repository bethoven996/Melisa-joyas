import { NextResponse } from "next/server";
import { supabaseServidor } from "@/lib/supabase/servidor";

// Link del mail de "Olvidé mi contraseña": canjea el código por una sesión y sigue a /panel/clave
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const siguiente = url.searchParams.get("siguiente") ?? "/panel";
  const destino = siguiente.startsWith("/panel") ? siguiente : "/panel";

  if (code) {
    const sb = await supabaseServidor();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(destino, url.origin));
  }
  return NextResponse.redirect(new URL("/panel/login", url.origin));
}
