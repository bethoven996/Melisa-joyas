import { CarritoProvider } from "@/components/Carrito";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PanelCarrito } from "@/components/PanelCarrito";
import { WhatsAppFlotante } from "@/components/WhatsAppFlotante";

export default function LayoutTienda({ children }: { children: React.ReactNode }) {
  return (
    <CarritoProvider>
      <Header />
      <main>{children}</main>
      <Footer />
      <PanelCarrito />
      <WhatsAppFlotante />
    </CarritoProvider>
  );
}
