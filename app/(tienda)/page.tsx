import Link from "next/link";
import Image from "next/image";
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
      {/* HERO: foto a todo el ancho con el texto encima */}
      <section className="relative isolate flex min-h-[720px] items-end overflow-hidden lg:min-h-[620px] lg:items-center">
        {tienda.fotoPortada ? (
          <Image
            src={tienda.fotoPortada}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
            style={{ objectPosition: tienda.encuadrePortada }}
          />
        ) : (
          <div className="absolute inset-0 -z-20 bg-foto" />
        )}
        {/* Velo para que el texto se lea: desde abajo en el celular, desde la izquierda en la compu */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-fondo from-40% via-fondo/60 via-60% to-transparent to-80% lg:bg-linear-to-r lg:from-fondo/90 lg:from-0% lg:via-fondo/45 lg:via-50% lg:to-transparent lg:to-100%"
        />
        <div className="mx-auto w-full max-w-[1240px] px-6 pb-12 pt-[360px] lg:py-20">
          <div className="flex max-w-[500px] flex-col gap-5">
            <p className="etiqueta text-dorado">Nueva colección</p>
            <h1 className="font-serif text-[42px] font-medium uppercase leading-[1.02] tracking-[0.02em] sm:text-[60px]">{tienda.frase}</h1>
            <p className="text-lg leading-relaxed text-tinta-suave">{tienda.descripcion}</p>
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Link href="#destacados" className="boton boton-borde">
                Ver colección
              </Link>
              <Link href="#nosotros" className="text-sm uppercase tracking-[0.14em] underline decoration-1 underline-offset-8 hover:text-dorado">
                Conocenos
              </Link>
            </div>
          </div>
        </div>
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
