import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

// Cliente con la sesión de quien está logueada (panel). Respeta la seguridad de la base.
export async function supabaseServidor() {
  const almacen = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => almacen.set(name, value, options));
        } catch {
          // Llamado desde un Server Component: lo renueva el proxy.
        }
      },
    },
  });
}

/** true si la cuenta tiene verificación en dos pasos y esta sesión todavía no ingresó el código */
export async function falta2FA(sb: Awaited<ReturnType<typeof supabaseServidor>>) {
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.nextLevel === "aal2" && data.currentLevel !== "aal2";
}

/** Devuelve el usuario si es admin (y pasó el 2FA si lo tiene activado); si no, null. */
export async function adminActual() {
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  if (await falta2FA(sb)) return null;
  const { data } = await sb.from("perfiles").select("rol, nombre").eq("user_id", user.id).maybeSingle();
  if (data?.rol !== "admin") return null;
  return { id: user.id, email: user.email ?? "", nombre: data.nombre as string | null };
}
