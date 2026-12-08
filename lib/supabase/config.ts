// Variables de entorno de Supabase (ver .env.example)
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** false = todavía no se configuró Supabase: la tienda usa data/productos.json */
export const hayBaseDeDatos = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const BUCKET_FOTOS = "productos";
export const BUCKET_COMPROBANTES = "comprobantes"; // privado: solo lo ve el panel

export const urlFoto = (ruta: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta}`;
