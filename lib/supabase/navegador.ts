"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

// Cliente del navegador (login y subida de fotos). Usa la sesión guardada en cookies.
export const supabaseNavegador = () => createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
