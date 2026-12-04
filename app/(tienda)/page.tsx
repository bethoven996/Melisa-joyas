import Link from "next/link";
import { categorias, tienda } from "@/lib/config";
import { destacados, productosDeCategoria } from "@/lib/productos";
import { Foto } from "@/components/Foto";
import { TarjetaProducto } from "@/components/TarjetaProducto";
import { iconosBeneficios } from "@/components/Iconos";

// Se regenera cada 5 minutos, y al instante cuando cambia la planilla o una foto
export const revalidate = 300;

export default async function Inicio() {
  const masVendidos = await destacados(8);
  // Solo mostramos categorías que tengan productos cargados
  const conProductos = (
    await Promise.all(categorias.map(async (c) => ({ ...c, productos: await productosDeCategoria(c.slug) })))
  ).filter((c) => c.productos.length > 0);

  return (
    <>
      {/* HERO */}
      <section className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-12 px-6 py-14">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
          <p className="etiqueta text-dorado">Nueva colección</p>
          <h1 className="text-[40px] font-normal uppercase leading-[1.08] tracking-[0.03em] sm:text-[56px]">{tienda.frase}</h1>
          <p className="max-w-[480px] text-lg leading-relaxed text-tinta-suave">{tienda.descripcion}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="#destacados" className="boton boton-lleno">
              Ver colección
            </Link>
            <Link href="#nosotros" className="boton boton-borde">
              Conocenos
            </Link>
          </div>
        </div>
        {/* Reemplazá por la foto principal: src="/hero.jpg" (subila a /public) */}
        <Foto src={tienda.fotoPortada ?? undefined} alt="Joyas de la colección" className="h-[420px] min-w-0 flex-[1_1_420px] sm:h-[520px]" prioridad sizes="50vw" />
      </section>

      {/* CATEGORÍAS */}
      <section aria-labelledby="cat" className="mx-auto max-w-[1240px] px-6 py-10">
        <h2 id="cat" className="mb-8 text-center font-serif text-4xl font-medium">
          Comprá por categoría
        </h2>
        <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
          {conProductos.map((c) => (
            <Link
              key={c.slug}
              href={`/categoria/${c.slug}`}
              className="group flex w-[calc(50%-0.5rem)] flex-col gap-3 lg:w-[calc(25%-0.94rem)]"
            >
              <Foto src={c.productos.find((p) => p.imagen)?.imagen} alt={c.nombre} className="aspect-[4/5]" />
              <span className="text-center text-sm uppercase tracking-[0.16em] group-hover:text-dorado">
                {c.nombre}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* DESTACADOS */}
      <section id="destacados" aria-labelledby="dest" className="mx-auto max-w-[1240px] scroll-mt-24 px-6 py-14">
        <h2 id="dest" className="mb-8 font-serif text-4xl font-medium">
          Más vendidos
        </h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {masVendidos.map((p) => (
            <TarjetaProducto key={p.codigo} p={p} />
          ))}
        </div>
      </section>

      {/* BENEFICIOS */}
      <section aria-label="Beneficios" className="bg-fondo-2">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-6 py-12 text-center sm:grid-cols-2 lg:grid-cols-4">
          {tienda.beneficios.map((b, i) => (
            <div key={b.titulo} className="flex flex-col items-center gap-2.5">
              {iconosBeneficios[i]}
              <strong className="font-medium">{b.titulo}</strong>
              <span className="text-sm text-tinta-suave">{b.texto}</span>
            </div>
          ))}
        </div>
      </section>

      {/* NOSOTROS */}
      <section
        id="nosotros"
        aria-labelledby="nos"
        className="mx-auto flex max-w-[1240px] scroll-mt-24 flex-wrap items-center gap-12 px-6 py-18"
      >
        {/* Reemplazá por una foto de ella o del taller */}
        <Foto src={tienda.fotoHistoria ?? undefined} alt="Nuestra historia" className="h-[400px] min-w-0 flex-[1_1_380px]" sizes="50vw" />
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <p className="etiqueta text-dorado">Nuestra historia</p>
          <h2 id="nos" className="font-serif text-[44px] font-medium leading-tight">
            Detrás de cada pieza
          </h2>
          <p className="text-[17px] leading-relaxed text-tinta-suave">{tienda.historia}</p>
        </div>
      </section>

      {/* INSTAGRAM */}
      <section className="bg-tinta text-fondo">
        <div className="mx-auto flex max-w-[720px] flex-col items-center gap-4 px-6 py-16 text-center">
          <h2 className="font-serif text-4xl font-medium">Seguinos en Instagram</h2>
          <p className="text-[15px] text-[#cfc6c9]">Lanzamientos, reposiciones y looks con nuestras piezas.</p>
          <a
            href={`https://instagram.com/${tienda.instagram}`}
            target="_blank"
            rel="noopener"
            className="boton mt-2 bg-dorado-claro text-tinta hover:bg-[#d8bc84]"
          >
            @{tienda.instagram}
          </a>
        </div>
      </section>
    </>
  );
}
