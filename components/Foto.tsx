import Image from "next/image";
import { IconoJoya } from "./Iconos";

// Muestra la foto si el producto la tiene; si no, un recuadro de "foto pendiente".
export function Foto({
  src,
  alt,
  className = "",
  prioridad = false,
  sizes = "(max-width: 640px) 50vw, 25vw",
  encuadre,
}: {
  src?: string;
  alt: string;
  className?: string;
  prioridad?: boolean;
  sizes?: string;
  /** Qué parte de la foto se muestra si se recorta, ej. "50% 80%" = más abajo */
  encuadre?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-foto ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={prioridad}
          style={encuadre ? { objectPosition: encuadre } : undefined}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gris">
          <IconoJoya size={36} />
          <span className="text-xs tracking-wider">Foto próximamente</span>
        </div>
      )}
    </div>
  );
}
