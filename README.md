# Tienda de joyería + panel de ventas

- **Tienda pública:** catálogo con carrito que cierra el pedido por WhatsApp.
- **Panel (`/panel`):** login de ella, dashboard, carga de ventas, pedidos de la web y fotos de productos.
- **Planilla de Google:** es donde ella edita precios, productos y stock. Los cambios se ven en la web en segundos, y las ventas del panel descuentan el stock en la planilla.

Stack: Next.js 16 · React 19 · Tailwind 4 · Supabase (base de datos, login, fotos) · Netlify · Google Apps Script.

```
   PLANILLA (Google Sheets) ──Apps Script──▶ /api/planilla ──▶ Supabase ──▶ tienda
            ▲                                                     │
            └──────────── stock después de cada venta ◀── panel ◀─┘
```

> **Sin Supabase configurado, la tienda igual funciona:** lee `data/productos.json` (generado desde el Excel con `npm run productos`). El panel necesita Supabase.

---

## Puesta en marcha (en orden)

### 1. Correrlo local
```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000  ·  panel: http://localhost:3000/panel
```

### 2. Supabase
1. Creá un proyecto en [supabase.com](https://supabase.com) (región **São Paulo**, la más cercana).
2. **SQL Editor** → pegá y corré, en este orden:
   - `supabase/migrations/0001_esquema.sql` (tablas, seguridad, funciones de ventas y sync)
   - `supabase/migrations/0002_fotos.sql` (bucket de fotos)
   - `supabase/migrations/0003_ofertas.sql` (columna de precio de oferta)
3. **Authentication → Sign In / Providers → Email:** desactivá **“Allow new users to sign up”**. Solo entra la cuenta que creás vos.
4. **Authentication → Users → Add user:** creá la cuenta de ella (email y contraseña, con *Auto Confirm*).
5. **SQL Editor:** corré `supabase/seed_admin.sql` con el email de ella. Esto le da permisos de admin.
6. **Authentication → URL Configuration:** en *Site URL* poné la URL de Netlify y en *Redirect URLs* agregá `https://TU-SITIO.netlify.app/panel/auth/callback`. Lo necesita “Olvidé mi contraseña”.
7. **Project Settings → API:** copiá URL, `anon` y `service_role` a `.env.local`.
8. Inventá un `PLANILLA_SECRETO` largo (`openssl rand -hex 24`) y ponelo en `.env.local`.

**Para probar sin la planilla de Google:** `npm run importar` carga `data/INVENTARIO.xlsx` en Supabase con las mismas reglas que el sync.

### 3. Netlify
1. Subí el proyecto a GitHub (el `.gitignore` ya deja afuera `.env.local` y el Excel con costos).
2. Netlify → **Add new site → Import from Git** → elegí el repo. Detecta Next.js solo.
3. **Site configuration → Environment variables:** cargá las mismas variables de `.env.local`.
4. Deploy. Cada push a GitHub vuelve a publicar.

### 4. Conectar la planilla (cuando ella la pase)
La planilla tiene que tener **una pestaña por categoría** con estos nombres (se cambian en `lib/mapeo-planilla.mjs` y en `apps-script/Codigo.gs`):

| Pestaña | Categoría en la web |
|---|---|
| AROS PLATA | Aros |
| PULSERAS | Pulseras |
| ANILLOS ACERO | Anillos |
| CADENITAS | Cadenas |
| GARGANTILLAS | Gargantillas |
| DIJES | Dijes |

Columnas (en cualquier orden, la fila 1 son los encabezados): **CODIGO · DESCRIPCION · Tipo · Costo · Precio venta · Precio oferta · Stock · Notas**, y opcionalmente una celda **“Margen de ganancia”** con el % debajo (como en el Excel que corregimos). Las demás pestañas (COMPRAS, etc.) se ignoran.

- **Precio oferta** (opcional): si tiene un valor menor al precio de venta, el producto aparece en **Ofertas** con el precio viejo tachado, y el carrito, los pedidos y el panel cobran ese precio. Para terminar la oferta, se borra la celda.
- **Notas**: `nuevo` → aparece en **Novedades** · `destacado` → sale primero en “Más vendidos”.

Pasos:
1. Si el inventario está en Excel: subilo a Google Drive → Abrir con Google Sheets → **Archivo → Guardar como Hoja de cálculo de Google**.
2. En la planilla: **Extensiones → Apps Script**. Borrá lo que haya y pegá `apps-script/Codigo.gs`.
3. ⚙️ **Configuración del proyecto → Propiedades del script** → agregá:
   - `API_URL` = `https://TU-SITIO.netlify.app/api/planilla`
   - `SECRETO` = el mismo valor que `PLANILLA_SECRETO`
4. **Implementar → Nueva implementación → Aplicación web**: *Ejecutar como*: **Yo**, *Quién tiene acceso*: **Cualquier usuario**. Copiá la URL que termina en `/exec` y cargala como `APPS_SCRIPT_URL` en Netlify (y en `.env.local`). Redeploy.
5. Recargá la planilla. Aparece el menú **Tienda → Instalar conexión**: aceptá los permisos que pide Google. Hace la primera sincronización completa.

A partir de ahí:
- Si ella **edita una fila** (precio, descripción, stock), se actualiza en la web en segundos.
- Si **agrega una fila** con descripción, aparece el producto.
- Si **borra una fila** o la deja sin descripción, el producto se oculta (no se borra, así no se pierden fotos ni ventas).
- Si **cambia el margen**, se recalculan todos los precios de esa hoja.
- Cuando **vende en el panel**, se descuenta el stock en la base y en la celda de la planilla.

> ⚠️ **El CÓDIGO no se cambia nunca.** Une la planilla, la web, las fotos y las ventas. Si se cambia “AR 001” por “AR 01”, el sistema lo toma como un producto nuevo.

Si cambiás el código del Apps Script, hay que hacer **Implementar → Administrar implementaciones → editar → Nueva versión** para que la app web tome los cambios.

### 5. Que Supabase no se pause
El plan gratis pausa el proyecto después de una semana sin uso. `.github/workflows/supabase-activo.yml` lo consulta cada 3 días. En GitHub → **Settings → Secrets and variables → Actions** cargá `SUPABASE_URL` y `SUPABASE_ANON_KEY`. Para probarlo: pestaña **Actions → Mantener Supabase activo → Run workflow**.

---

## Cómo funciona por dentro

**Seguridad**
- La tienda (usuario anónimo) solo puede **leer productos activos y sin la columna costo**. Lo controla la base con Row Level Security, no el código del frontend.
- Ventas, pedidos, costos y movimientos: **solo admin**.
- Las ventas se registran con la función `registrar_venta()`, en **una transacción**: crea la venta, descuenta stock y no deja vender sin stock.
- `/api/planilla` exige el secreto compartido. La clave `service_role` solo vive en el servidor.

**Conflictos de stock**
- Si ella corrige el stock a mano en la planilla, **gana la planilla** (es su conteo físico).
- Si hay una venta que todavía no llegó a la planilla, se respeta el stock de la base hasta que se escriba.
- Si la planilla no responde al vender, queda pendiente: se ve el número en “Sincronizar planilla” y se reintenta en la próxima venta o al tocar ese botón.

**Pedidos de la web:** cuando el cliente toca “Enviar pedido por WhatsApp”, además se guarda como *pendiente* (los precios se recalculan en el servidor). En el panel → Pedidos → “Registrar venta” lo convierte en venta.

## Pruebas
```bash
npm run test:sql        # 29 pruebas de la base en un Postgres local (permisos, ventas, stock, sync, anulaciones)
npm run test:planilla   # el Apps Script contra una planilla simulada con data/INVENTARIO.xlsx
```

## Estructura
```
app/(tienda)/               Tienda pública (inicio, categoría, producto)
app/panel/login             Login
app/panel/(protegido)/      Panel: dashboard, ventas, ventas/nueva, pedidos, productos
app/panel/acciones.ts       Acciones del servidor (registrar/anular venta, fotos, sincronizar)
app/api/planilla            Recibe los cambios de la planilla
app/api/pedidos             Guarda los pedidos de la tienda
proxy.ts                    Protege /panel (sesión)
lib/config.ts               ← datos de la tienda (nombre, WhatsApp, textos)
lib/mapeo-planilla.mjs      Reglas para leer la planilla (pestañas, columnas, qué se publica)
lib/planilla.ts             Escribe el stock en la planilla
lib/supabase/               Clientes de Supabase (público, sesión, navegador, admin)
supabase/migrations/        SQL de la base
apps-script/Codigo.gs       Script que se pega en la planilla
scripts/                    Importar Excel a Supabase / generar productos.json
```

## Editar textos y estilo
| Qué | Dónde |
|---|---|
| Nombre, WhatsApp, Instagram, textos, beneficios, opciones de entrega | `lib/config.ts` |
| Colores y tipografías | `app/globals.css` (bloque `@theme`) |
| Textos de envíos y cuidados | `app/(tienda)/producto/[codigo]/page.tsx` |
| Canales y medios de pago del panel | `lib/panel/formato.ts` (y el `check` en `0001_esquema.sql`) |
| Opciones de la barra (Novedades, Ofertas…), cuántas categorías se ven antes de “Más”, rangos de Regalos | `lib/config.ts` (`secciones`, `categoriasEnBarra`, `rangosRegalo`) |
