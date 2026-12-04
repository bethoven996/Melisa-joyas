import type { Metadata } from "next";
import Link from "next/link";
import { rangosRegalo } from "@/lib/config";
import { agotado, precio, precioFinal, todosLosProductos } from "@/lib/productos";
import { Grilla } from "@/components/Listado";

export const metadata: Metadata = { title: "Regalos" };
export const revalidate = 300;

// Se arma sola: agrupa los productos disponibles por rango de precio (rangos en lib/config.ts)
export default async function Regalos() {
  const disponibles = (await todosLosProductos())
    .filter((p) => !agotado(p))
    .sort((a, b) => precioFinal(a) - precioFinal(b));

  const limites = [0, ...rangosRegalo, Infinity];
  const grupos = limites.slice(0, -1).map((desde, i) => {
    const hasta = limites[i + 1];
    return {
      id: `rango-${i}`,
      titulo: desde === 0 ? `Hasta ${precio(hasta)}` : hasta === Infinity ? `Más de ${precio(desde)}` : `De ${precio(desde)} a ${precio(hasta)}`,
      productos: disponibles.filter((p) => precioFinal(p) > desde && precioFinal(p) <= hasta),
    };
  }).filter((g) => g.productos.length > 0);

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-10">
      <nav aria-label="Ruta" className="mb-6 text-[13px] text-gris">
        <Link href="/" className="hover:text-tinta">Inicio</Link> / Regalos
      </nav>
      <h1 className="mb-2 text-3xl uppercase tracking-[0.03em] sm:text-4xl">Regalos</h1>
      <p className="mb-8 max-w-[640px] text-tinta-suave">
        Ideas para regalar según cuánto quieras gastar.
      </p>

      {grupos.length > 1 && (
        <nav aria-label="Rangos de precio" className="mb-10 flex flex-wrap gap-2 text-sm">
          {grupos.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="border border-linea px-4 py-2 hover:border-tinta">{g.titulo}</a>
          ))}
        </nav>
      )}

      {grupos.length === 0 ? (
        <p className="py-16 text-center text-tinta-suave">Estamos cargando el catálogo.</p>
      ) : (
        <div className="flex flex-col gap-14">
          {grupos.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-t`} className="scroll-mt-40">
              <h2 id={`${g.id}-t`} className="mb-6 font-serif text-3xl font-medium">{g.titulo}</h2>
              <Grilla productos={g.productos} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
