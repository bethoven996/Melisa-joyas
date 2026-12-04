import type { Metadata } from "next";
import { todosLosProductos } from "@/lib/productos";
import { ListaFavoritos } from "@/components/ListaFavoritos";

export const metadata: Metadata = { title: "Favoritos", robots: { index: false } };
export const revalidate = 300;

// Los favoritos viven en el navegador del cliente: la página recibe el catálogo y filtra del lado del cliente
export default async function Favoritos() {
  return <ListaFavoritos productos={await todosLosProductos()} />;
}
