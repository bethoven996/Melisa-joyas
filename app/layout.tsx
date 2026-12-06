import type { Metadata } from "next";
// Tipografías alojadas en el propio sitio (no dependen de Google Fonts)
import "@fontsource/marcellus/400.css"; // títulos (tiene un solo peso)
import "@fontsource/nunito-sans/300.css"; // textos, menú y botones
import "@fontsource/nunito-sans/400.css";
import "@fontsource/nunito-sans/500.css";
import "@fontsource/nunito-sans/600.css";
import "./globals.css";
import { tienda } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: tienda.nombre, template: `%s | ${tienda.nombre}` },
  description: tienda.frase,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
