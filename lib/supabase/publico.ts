import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

// Cliente SIN sesión para la tienda pública: solo puede leer productos activos (sin costo).
// No usa cookies, así las páginas se pueden cachear.
export const supabasePublico = () =>
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
