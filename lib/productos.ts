import { cache } from "react";
import respaldo from "@/data/productos.json";
import { categorias, type CategoriaSlug } from "./config";
import { hayBaseDeDatos, urlFoto } from "./supabase/config";
import { supabasePublico } from "./supabase/publico";

export type Producto = {
  id?: string;
  codigo: string; // ej. "AR 001"
  nombre: string;
  categoria: CategoriaSlug;
  tipo: string;
  precio: number; // precio normal
  precioOferta?: number | null; // si es menor al precio normal, el producto está en oferta
  stock: number | null; // null = sin dato, se muestra disponible
  imagen?: string; // foto principal
  imagenes?: string[]; // todas las fotos, la principal primero
  descripcion?: string;
  nuevo?: boolean;
  destacado?: boolean;
};

/**
 * Catálogo de la tienda. Con Supabase configurado lee de la base (solo productos activos, sin costo);
 * si no, usa data/productos.json (generado desde el Excel).
 * `cache` evita repetir la consulta dentro de un mismo render.
 */
export const todosLosProductos = cache(async (): Promise<Producto[]> => {
  if (!hayBaseDeDatos) return respaldo as Producto[];

  const { data, error } = await supabasePublico()
    .from("productos")
    .select("id, codigo, nombre, categoria, tipo, precio, precio_oferta, stock, nuevo, destacado, producto_fotos(ruta, orden)")
    .eq("activo", true)
    .order("codigo");

  if (error) {
    console.error("No se pudo leer el catálogo de Supabase:", error.message);
    return [];
  }

  return data.map((p) => {
    const subidas = [...(p.producto_fotos ?? [])]
      .sort((a, b) => a.orden - b.orden)
      .map((f) => urlFoto(f.ruta));
    // Si todavía no se subió ninguna foto desde el panel, usa la de muestra de /public/productos
    const muestra = (respaldo as Producto[]).find((r) => r.codigo === p.codigo)?.imagen;
    const fotos = subidas.length ? subidas : muestra ? [muestra] : [];
    return {
      id: p.id,
      codigo: p.codigo,
      nombre: p.nombre,
      categoria: p.categoria as CategoriaSlug,
      tipo: p.tipo ?? "",
      precio: Number(p.precio),
      precioOferta: p.precio_oferta === null ? null : Number(p.precio_oferta),
      stock: p.stock,
      nuevo: p.nuevo,
      destacado: p.destacado,
      imagen: fotos[0],
      imagenes: fotos,
    };
  });
});

// Para las URLs: "AR 001" → "ar-001"
export const slugCodigo = (codigo: string) => codigo.trim().toLowerCase().replace(/\s+/g, "-");

export const agotado = (p: Producto) => p.stock !== null && p.stock <= 0;

export const enOferta = (p: Producto) => p.precioOferta != null && p.precioOferta < p.precio;

/** Lo que se cobra: el precio de oferta si hay, si no el normal */
export const precioFinal = (p: Producto) => (enOferta(p) ? p.precioOferta! : p.precio);

export const porcentajeOff = (p: Producto) => (enOferta(p) ? Math.round((1 - p.precioOferta! / p.precio) * 100) : 0);

const disponiblesPrimero = (a: Producto, b: Producto) => Number(agotado(a)) - Number(agotado(b));

export async function novedades() {
  return (await todosLosProductos()).filter((p) => p.nuevo).sort(disponiblesPrimero);
}

export async function ofertas() {
  return (await todosLosProductos()).filter(enOferta).sort((a, b) => porcentajeOff(b) - porcentajeOff(a));
}

export const categoriaPorSlug = (slug: string) => categorias.find((c) => c.slug === slug);

export async function productosDeCategoria(slug: string) {
  return (await todosLosProductos()).filter((p) => p.categoria === slug);
}

export async function productoPorSlug(slug: string) {
  return (await todosLosProductos()).find((p) => slugCodigo(p.codigo) === slug);
}

export async function destacados(cantidad = 8) {
  const todos = await todosLosProductos();
  // Primero los marcados como destacados; dentro de cada grupo, los que tienen foto
  const conFotoPrimero = (a: Producto, b: Producto) => Number(!a.imagen) - Number(!b.imagen);
  const marcados = todos.filter((p) => p.destacado && !agotado(p)).sort(conFotoPrimero);
  const resto = todos.filter((p) => !p.destacado && !agotado(p)).sort(conFotoPrimero);
  return [...marcados, ...resto].slice(0, cantidad);
}

export async function relacionados(p: Producto, cantidad = 4) {
  return (await todosLosProductos())
    .filter((o) => o.codigo !== p.codigo && o.categoria !== p.categoria && !agotado(o))
    .slice(0, cantidad);
}

export const precio = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
