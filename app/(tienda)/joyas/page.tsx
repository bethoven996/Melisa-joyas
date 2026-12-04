import type { Metadata } from "next";
import Link from "next/link";
import { categorias } from "@/lib/config";
import { agotado, todosLosProductos } from "@/lib/productos";
import { Listado } from "@/components/Listado";

export const metadata: Metadata = { title: "Todas las joyas" };
export const revalidate = 300;

export default async function TodasLasJoyas() {
  const todos = await todosLosProductos();
  const productos = [...todos].sort((a, b) => Number(agotado(a)) - Number(agotado(b)));
  const conProductos = categorias.filter((c) => todos.some((p) => p.categoria === c.slug));

  return (
    <Listado titulo="Todas las joyas" productos={productos} vacio="Estamos cargando el catálogo.">
      <nav aria-label="Categorías" className="mb-8 flex flex-wrap gap-2 text-sm">
        {conProductos.map((c) => (
          <Link key={c.slug} href={`/categoria/${c.slug}`} className="border border-linea px-4 py-2 hover:border-tinta">
            {c.nombre}
          </Link>
        ))}
      </nav>
    </Listado>
  );
}
