import Link from "next/link";
import { categorias, tienda } from "@/lib/config";
import { linkWhatsApp, mensajeConsulta } from "@/lib/whatsapp";

export function Footer() {
  return (
    <footer className="bg-tinta text-[#cfc6c9]">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-6 py-12 text-sm sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <span className="font-serif text-2xl tracking-[0.12em] text-fondo">{tienda.nombre}</span>
          <span>{tienda.ciudad}</span>
          <span>{tienda.horario}</span>
        </div>
        <div className="flex flex-col gap-2">
          <strong className="font-medium text-fondo">Categorías</strong>
          {categorias.map((c) => (
            <Link key={c.slug} href={`/categoria/${c.slug}`} className="hover:text-fondo">
              {c.nombre}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <strong className="font-medium text-fondo">Contacto</strong>
          <a href={linkWhatsApp(mensajeConsulta())} target="_blank" rel="noopener" className="hover:text-fondo">
            WhatsApp
          </a>
          <a
            href={`https://instagram.com/${tienda.instagram}`}
            target="_blank"
            rel="noopener"
            className="hover:text-fondo"
          >
            Instagram @{tienda.instagram}
          </a>
        </div>
      </div>
      <div className="border-t border-[#3a3338] px-6 py-4 text-center text-xs">
        © {new Date().getFullYear()} {tienda.nombre}
      </div>
    </footer>
  );
}
