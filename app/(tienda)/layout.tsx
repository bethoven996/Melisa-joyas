import { CarritoProvider } from "@/components/Carrito";
import { FavoritosProvider } from "@/components/Favoritos";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PanelCarrito } from "@/components/PanelCarrito";
import { WhatsAppFlotante } from "@/components/WhatsAppFlotante";
import { menuCategorias } from "@/lib/productos";

export default async function LayoutTienda({ children }: { children: React.ReactNode }) {
  const menu = await menuCategorias();
  return (
    <CarritoProvider>
      <FavoritosProvider>
        <Header menu={menu} />
        <main>{children}</main>
        <Footer />
        <PanelCarrito />
        <WhatsAppFlotante />
      </FavoritosProvider>
    </CarritoProvider>
  );
}
