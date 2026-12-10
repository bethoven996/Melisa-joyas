// ─────────────────────────────────────────────────────────────
// DATOS DE LA TIENDA: editá este archivo con la info real.
// ─────────────────────────────────────────────────────────────

export const tienda = {
  nombre: "Runa Accesorios",
  // Imagen del logo dentro de /public (ej. "/logo.png"). Con null se muestra el nombre en texto.
  logo: "/logo-runa.png" as string | null,
  // Fotos del inicio (dentro de /public). Con null se muestra el recuadro "Foto próximamente".
  fotoPortada: "/fotos/fondo.jpg" as string | null,
  // Qué parte de la foto de portada se ve (horizontal vertical). Ej: "50% 60%"
  encuadrePortada: "50% 60%",
  fotoHistoria: "/fotos/historia.jpg" as string | null,
  frase: "Brillo para todos los días",
  descripcion:
    "Piezas de plata y acero pensadas para acompañarte todos los días, del trabajo a la salida.",

  // Número de WhatsApp en formato internacional, SIN +, espacios ni guiones.
  // Argentina celular: 549 + característica sin 0 + número sin 15.
  // Ej: Rosario 341 15 555-1234  →  "5493415551234"
  whatsapp: "5493413266765",

  instagram: "usuario", // sin @
  ciudad: "Rosario, Santa Fe",
  horario: "Lunes a sábado de 10 a 19 h",

  barraSuperior: "Envíos a todo el país · Retiro sin cargo en Rosario",

  historia:
    "[HISTORIA DE LA MARCA: cómo empezó, quién está detrás, qué la inspira. 3 o 4 líneas que generen confianza.]",

  beneficios: [
    { titulo: "Envíos a todo el país", texto: "[Correo / moto en la ciudad]" },
    { titulo: "Medios de pago", texto: "[Transferencia, Mercado Pago, efectivo]" },
    { titulo: "Garantía", texto: "[Política de cambios y garantía]" },
    { titulo: "Packaging de regalo", texto: "[Cajita / bolsita incluida]" },
  ],

  // Opciones de entrega que el cliente elige antes de mandar el pedido.
  entregas: ["Retiro en persona", "Envío en Rosario", "Envío al interior"],

  // Datos para transferir: se muestran en la página donde el cliente sube el comprobante.
  // Si alias queda vacío, no se muestran.
  transferencia: {
    alias: "",
    cbu: "",
    titular: "",
    banco: "",
  },
};

// Categorías: el "slug" tiene que coincidir con el campo "categoria" de cada producto.
export const categorias = [
  { slug: "cadenas", nombre: "Cadenas" },
  { slug: "pulseras", nombre: "Pulseras" },
  { slug: "aros", nombre: "Aros" },
  { slug: "anillos", nombre: "Anillos" },
  { slug: "gargantillas", nombre: "Gargantillas" },
  { slug: "dijes", nombre: "Dijes" },
] as const;

export type CategoriaSlug = (typeof categorias)[number]["slug"];

// Tipos FIJOS del menú desplegable. Si una categoría está acá, el menú muestra esta lista;
// si no, muestra los tipos que haya en la columna "Tipo" del Excel.
// Para que un producto aparezca en un tipo, en el Excel su "Tipo" tiene que decir lo mismo (ej. "Cuff").
export const tiposFijos: Partial<Record<CategoriaSlug, string[]>> = {
  pulseras: ["Pasantes", "Colgantes", "Argollas", "Cuff", "Aros tipo piercing", "Individuales", "Trepadores", "Balis", "Abridores"],
};

// Barra de navegación: estas secciones van primero, después las categorías.
export const secciones = [
  { href: "/novedades", nombre: "Novedades" },
  { href: "/ofertas", nombre: "Ofertas" },
  { href: "/regalos", nombre: "Regalos" },
  { href: "/joyas", nombre: "Todas las joyas" },
];

// Cuántas categorías se ven directo en la barra; las demás van en "Más ▾"
export const categoriasEnBarra = 4;

// Rangos de la página Regalos (en pesos): "Hasta $10.000", "De $10.000 a $20.000", "Más de $20.000"
export const rangosRegalo = [10000, 20000];
