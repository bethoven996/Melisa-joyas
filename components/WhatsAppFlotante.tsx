import { linkWhatsApp, mensajeConsulta } from "@/lib/whatsapp";
import { IconoWhatsApp } from "./Iconos";

export function WhatsAppFlotante() {
  return (
    <a
      href={linkWhatsApp(mensajeConsulta())}
      target="_blank"
      rel="noopener"
      aria-label="Escribinos por WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-tinta text-fondo shadow-[0_6px_20px_rgba(30,26,29,0.25)] hover:bg-[#3a3338]"
    >
      <IconoWhatsApp size={26} />
    </a>
  );
}
