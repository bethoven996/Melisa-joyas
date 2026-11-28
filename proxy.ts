import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Protege /panel: renueva la sesión y manda al login a quien no esté logueada.
// (El chequeo de que sea admin se hace además en el layout del panel y en la base.)
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const ruta = request.nextUrl.pathname;
  const esLogin = ruta === "/panel/login";
  const esPublica = esLogin || ruta.startsWith("/panel/auth/");

  if (!url || !anon) {
    return esPublica ? NextResponse.next() : NextResponse.redirect(new URL("/panel/login", request.url));
  }

  let respuesta = NextResponse.next({ request });
  const sb = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await sb.auth.getUser();

  if (!user && !esPublica) return NextResponse.redirect(new URL("/panel/login", request.url));
  if (user && esLogin) return NextResponse.redirect(new URL("/panel", request.url));
  return respuesta;
}

export const config = { matcher: ["/panel/:path*"] };
