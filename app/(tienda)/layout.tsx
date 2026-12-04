import { CarritoProvider } from "@/components/Carrito";
import { FavoritosProvider } from "@/components/Favoritos";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PanelCarrito } from "@/components/PanelCarrito";
import { WhatsAppFlotante } from "@/components/WhatsAppFlotante";

export default function LayoutTienda({ children }: { children: React.ReactNode }) {
  return (
    <CarritoProvider>
      <FavoritosProvider>
        <Header />
        <main>{children}</main>
        <Footer />
        <PanelCarrito />
        <WhatsAppFlotante />
      </FavoritosProvider>
    </CarritoProvider>
  );
}
