# WORK_LOG.md

## 2026-12-16 - Pedido por WhatsApp, páginas legales y carrito

- Rama usada: `feature/whatsapp-order-legal` (desde `feature/store-experience`).
- Cambios realizados:
  - Checkout: si no hay medio de pago para el cliente, envía el pedido por WhatsApp con productos, tallas y total. No crea el pedido en el panel ni reserva stock.
  - Contacto y "Olvidé mi contraseña": si el correo no funciona, lo dicen y ofrecen WhatsApp.
  - Páginas `/terminos` y `/privacidad`, enlazadas en footer, checkout y login.
  - Las 346 comunas en el formulario de envío (`src/lib/chile-regions.ts`).
  - El panel del carrito ya no reaparece abierto al recargar.
  - Ícono del sitio e imagen al compartir la portada y la tienda.
- Validaciones: type-check, Prettier, tests, build y recorrido en navegador (móvil y escritorio) con Postgres desechable.
- Pendientes: `RESEND_API_KEY` no existe en producción, no sale ningún correo; agregar razón social y RUT a los términos.

## 2026-12-16 - Experiencia de compra, login con Google y reintento de pago

- Rama usada: `feature/store-experience` (desde `origin/main`). Sin publicar.
- Cambios realizados:
  - Ficha de producto: compra antes que la descripción, barra fija en móvil, aviso junto a la talla, costo de envío, guía de tallas con recomendador y WhatsApp.
  - Catálogo: los agotados se marcan y quedan al final; 24 productos por página.
  - Contacto, WhatsApp, Instagram y guía de tallas se editan en `/admin/settings`. Se quitaron el teléfono, el Telegram y el newsletter que no funcionaban.
  - Error de hidratación de la portada: Vercel la regenera como `/index`.
  - Login con Google (opcional). No se vincula a cuentas con contraseña ni a cuentas del equipo.
  - Mercado Pago: una tarjeta rechazada ya no cancela el pedido; el stock se libera al vencer la reserva.
  - CSP compatible con Google Analytics; `callbackUrl` del login solo acepta rutas propias; `nosotros.JPG` de 14 MB a 165 KB.
- Validaciones: type-check, Prettier, 456 tests, build y recorrido en navegador con Postgres 16 desechable.
- Pendientes:
  - Aplicar `20261216120000_add_user_google_id` en producción antes de desplegar.
  - `harrysboutique.cl` no existe en DNS: el correo público no recibe mensajes.
  - Alertas de `npm audit` que requieren cambios mayores (zod 4, mercadopago 3, herramientas de Prisma y Sentry).

## 2026-12-13 - Fase 2 Blue Express: dimensiones en API de productos, cotizador y seguimiento en pedidos

- Rama usada: `feature/security-perf-blueexpress-prep`.
- Objetivo: habilitar captura de peso/dimensiones desde la API de productos, exponer el endpoint base de cotización de envíos y mostrar seguimiento directo de Blue Express al cliente.
- Archivos modificados:
  - `harrys-boutique-next/src/app/api/products/route.ts`
  - `harrys-boutique-next/src/app/api/products/[id]/route.ts`
  - `harrys-boutique-next/src/app/api/shipping/quote/route.ts`
  - `harrys-boutique-next/src/app/api/shipping/quote/__tests__/route.test.ts`
  - `harrys-boutique-next/src/lib/shipping/blue-express.ts`
  - `harrys-boutique-next/src/lib/shipping/__tests__/blue-express.test.ts`
  - `harrys-boutique-next/src/components/store/orders-list.tsx`
- Cambios realizados:
  - Agregados `weightGrams`, `lengthCm`, `widthCm` y `heightCm` (opcionales/nullable) a las validaciones Zod de creación y actualización de productos.
  - Creado `POST /api/shipping/quote` con rate limiting, cálculo de peso físico/volumétrico (`buildParcelMetrics`) y fallback a las tarifas configuradas de la tienda mientras se habilitan credenciales API de Blue Express.
  - Agregado helper `isBlueExpressCourier` y enlace directo de seguimiento a Blue Express en `OrdersList`, además de preferir `order.shippingFee` persistido sobre el cálculo derivado.
- Validaciones ejecutadas:
  - `npm run type-check`: OK.
  - `npm run lint`: OK.
  - `npm run test`: OK (42 archivos, 440 tests pasando).
- Pendientes:
  - Conectar la llamada real a la API de Blue Express dentro de `POST /api/shipping/quote` y la emisión de etiquetas en `/admin/orders` una vez recibidas las credenciales empresa y tabla de comunas.
  - Agregar inputs de peso/dimensiones en el formulario de edición/wizard de productos en `/admin/products` si se quiere editarlos desde UI.

## 2026-12-13 - Hardening de seguridad, ISR en producto y base para Blue Express empresa

- Rama usada: `feature/security-perf-blueexpress-prep` (creada desde `release/ml-sync-guest-checkout`).
- Objetivo: cerrar vulnerabilidades críticas/altas de dependencias de producción, proteger el login contra fuerza bruta, activar caché ISR en fichas de producto y dejar lista la base de esquema y lógica de envío para integrar Blue Express (cuenta empresa).
- Archivos modificados:
  - `harrys-boutique-next/package-lock.json`
  - `harrys-boutique-next/Dockerfile`
  - `harrys-boutique-next/prisma/schema.prisma`
  - `harrys-boutique-next/prisma/migrations/20261213200000_add_shipping_blue_express_fields/migration.sql`
  - `harrys-boutique-next/src/app/api/auth/[...nextauth]/route.ts`
  - `harrys-boutique-next/src/app/api/auth/__tests__/nextauth-route.test.ts`
  - `harrys-boutique-next/src/app/(store)/product/[id]/page.tsx`
  - `harrys-boutique-next/src/app/(store)/about/page.tsx`
  - `harrys-boutique-next/src/app/api/orders/route.ts`
  - `harrys-boutique-next/src/lib/shipping/blue-express.ts`
  - `harrys-boutique-next/src/lib/shipping/__tests__/blue-express.test.ts`
  - `harrys-boutique-next/.env.production.example`
  - `harrys-boutique-next/PRODUCTION_CHECKLIST.md`
- Cambios realizados:
  - Ejecutado `npm audit fix` no disruptivo: las vulnerabilidades de producción bajaron de 36 (4 críticas, 13 altas) a 12 (0 críticas, 5 altas), parcheando `@auth/core`, `next` (16.5.1), `sharp`, `undici`, `postcss` y `@sentry/nextjs`.
  - Actualizado `Dockerfile` de `node:20-alpine` a `node:22-alpine`.
  - Agregado rate limiting (`10` intentos / `15 min` por IP) en `POST /api/auth/callback/credentials` con tests unitarios.
  - Activado ISR (`revalidate = 300`) en `/product/[id]` y fallback resiliente en `/about` si la BD no responde durante prerender.
  - Agregados campos de dimensiones/peso en `Product` y campos de despacho (`shippingFee`, `shippingService`, `shippingProviderOrderId`, `shippingLabelUrl`, `shippingStatus`) en `Order` + migración SQL y persistencia de `shippingFee` al crear órdenes.
  - Creado módulo base `src/lib/shipping/blue-express.ts` (peso físico/volumétrico, detección de credenciales empresa y URL de tracking) con tests unitarios.
- Validaciones ejecutadas:
  - `npx prisma generate`: OK.
  - `npm run type-check`: OK.
  - `npm run lint`: OK.
  - `npm run test`: OK (41 archivos, 436 tests pasando).
  - `npm audit --omit=dev`: 0 críticas, 5 altas (remanentes requieren breaking changes en `zod` v4 / `mercadopago` v3 o dependencias transitivas de build).
  - `npm run build`: compilación y TypeScript OK; prerender de `/` falló por conectividad local a `db.ilsfxatbkzykejtdmfrx.supabase.co:5432` (BD remota inalcanzable desde este entorno).
- Resultado: fase estable y verificada en código/tests; lista para aplicar migración en staging/producción.
- Pendientes:
  - Confirmar con Blue Express acceso API empresa, catálogo de comunas y credenciales para conectar cotizador (`/api/shipping/quote`) y emisión de etiquetas en admin.
  - Planificar en una fase aparte la migración a `zod` v4 y `mercadopago` v3 para cerrar las vulnerabilidades altas restantes.
  - Conectar `withSentryConfig` / `instrumentation.ts` si se activa Sentry en producción.
- Riesgos detectados:
  - Aplicar `20261213200000_add_shipping_blue_express_fields` con `npm run db:migrate:deploy` antes de desplegar esta rama.

## 2026-09-02 - Limpieza final: quitar sección "Guía Harry's" y tokenizar navbar

- Rama usada: `feature/storefront-style-regularization`.
- Objetivo: cerrar cabos sueltos detectados durante la revisión visual de `/tienda`.
- Cambios:
  - Se quitó la sección "Guía Harry's" (3 pasos: talla, personalidad, confianza) al final de `/tienda` por pedido explícito del usuario. Se limpió el import `SectionTitle` que quedó sin uso.
  - `ProductGridSkeleton` (no usado actualmente pero vivo en el código) tenía columnas/gap desactualizados (`grid-cols-4 gap-6`) respecto al grid real (`xl:5 2xl:6 gap-4/5`); se igualó para evitar un futuro layout shift si se conecta a un `Suspense`.
  - `CollectionFilters`: el fondo del drawer de filtros mobile usaba `bg-[#fbf7ef]` hardcodeado en vez de `var(--color-background)`.
  - `Navbar`: quedaban ~15 valores hex sueltos (gradiente de fondo, bordes de dropdowns, texto de links, buscador desktop, indicador de sección activa) de antes de la regularización visual. Se reemplazaron todos por las variables ya definidas en `globals.css` (`--color-stitch-line`, `--color-surface`, `--color-panel-soft`, `--color-surface-warm`, `--color-text-secondary`, `--color-accent`, `--color-ink`, `--color-gold-dark`, `--color-dashed`, `--color-craft-edge`), eligiendo en cada caso el token cuyo valor es igual o casi idéntico al hex original para no alterar el resultado visual.
- Validaciones: `npm run type-check` OK; `npm run test` OK (309 tests); verificación visual en browser (mobile y `/tienda`); Prettier aplicado.
- Pendientes sugeridos (no implementados, quedan para decidir prioridad): mensaje de "sin resultados" distinto para búsqueda de texto vs. filtros; estado de carga visual en la grilla mientras se aplica un filtro/búsqueda (hoy no hay feedback de "cargando").

## 2026-09-02 - Hero de /tienda full-bleed + botones pill completos

- Rama usada: `feature/storefront-style-regularization`.
- Objetivo: eliminar el gap/marco visible entre el navbar y el hero de la tienda (quedaba como card flotante con borde/sombra/esquinas redondeadas) y corregir los botones craft/ghost-gold, que se veían con el exterior en pill pero la "costura" dashed interior con esquinas cuadradas.
- Archivos modificados: `src/app/(store)/tienda/page.tsx`, `src/components/store/store-editorial-header.tsx`, `src/app/globals.css`.
- Cambios:
  - `StoreEditorialHeader` dejó de ser una card (`rounded-[2rem]`, `border`, `shadow`, overlay dashed) para ser una sección `border-b` que respeta el ancho de contenido (`max-w-[1536px]`) pero sin marco propio.
  - En `tienda/page.tsx` se sacó el hero del contenedor con `pt-6`/padding y se envolvió en `-mx-4 sm:-mx-[5vw] md:-mx-[7vw] lg:-mx-[9vw]` (mismo patrón que usa `HomePage` para el hero), cancelando el padding-inline de `.ui-store-main` y logrando que quede pegado y a todo el ancho justo debajo del navbar.
  - `.ui-button-craft` y `.ui-button-ghost-gold`: `border-radius` del contenedor y del `<span>` interior (la costura dashed) pasaron de `0.7rem`/`0.375rem` a `9999px` (pill completo). Este fix es global, así que también corrige el hero del Home, que usaba las mismas clases.
- Validaciones: `npm run type-check` OK; `npm run test` OK (309 tests); verificación visual en browser en `localhost:3000/tienda`.
- Riesgos: ninguno detectado; cambio es puramente visual y reutiliza clases existentes.

## 2026-09-02 - Fix scroll-jump al buscar + panel promocional en /tienda

- Rama usada: `feature/storefront-style-regularization`.
- Objetivo: corregir que la página saltara al top al escribir en el buscador (o usar filtros/orden), y quitar el panel "Cada detalle tiene una historia" que cortaba la grilla de productos en medio de una fila.
- Archivos modificados: `search-input.tsx`, `sort-select.tsx`, `collection-filters.tsx`, `product-grid.tsx`.
- Causa raíz del scroll-jump: `router.push`/`router.replace` de Next.js hacen scroll-to-top por defecto en cada navegación (aunque sea solo un cambio de query string). Se agregó `{ scroll: false }` a todas las llamadas de navegación del catálogo (búsqueda, orden, filtros de categoría/color/talla, limpiar filtros).
- Panel promocional: antes se inyectaba dentro del `.map()` de productos en la posición fija `index === 3`, con `col-span` distinto al de la fila (rompía la alineación en xl/2xl con 5-6 columnas y se repetía en cada página). Se sacó del grid y ahora se renderiza como bloque completo debajo de la grilla, una sola vez, solo en la página 1.
- Validaciones: `npm run type-check` OK; `npm run test` OK (309 tests); Prettier aplicado.
- Pendientes: revisión visual en browser para confirmar que el scroll ya no salta.

## 2026-09-02 - Densidad y layout de /tienda

- Rama usada: `feature/storefront-style-regularization`.
- Objetivo: corregir el catálogo desbordado (cards gigantes en pantallas anchas) y adoptar el layout del mockup (hero con foto única, fila de categorías, franja de confianza) manteniendo la paleta cream/oro.
- Archivos modificados: `src/app/(store)/tienda/page.tsx`, `src/components/store/store-editorial-header.tsx`, `product-card.tsx`, `product-grid.tsx`, `sort-select.tsx`, `src/app/globals.css`, `__tests__/store-editorial-header.test.tsx`.
- Cambios realizados:
  - Causa raíz de las "imágenes gigantes": `/tienda` no tenía `max-width` (solo padding en `vw`) y el grid se topaba en `lg:grid-cols-4`. Se añadió `max-w-[1536px]` y escalado `xl:5 / 2xl:6` columnas, con `sizes` de `next/image` acorde.
  - `ProductCard` compacto: `.ui-button-sm` nuevo, badges de 9px, nombre a 13px, tarjeta en flex column para alturas parejas.
  - Header de tienda: copy + CTAs a la izquierda y una sola foto lifestyle a la derecha con tres tarjetas de garantía superpuestas (chips apilados en mobile). Se eliminaron las tres tiras verticales de categoría.
  - Nuevos `StoreCategoryRow` (3 tarjetas landscape) y `StoreTrustStrip` (5 sellos) bajo el header.
  - Toolbar del catálogo en `flex-wrap` con anchos fijos: se elimina el recorte del buscador y del select de orden.
- Validaciones: `npm run type-check` OK; `npm run test` OK (309 tests); Prettier aplicado a los archivos tocados.
- Pendientes: revisión visual en 1440 / 2560 / 390; decidir si `/tienda?category=` merece copy propio en el header.
- Riesgos: el header usa `/bannerharryluna.JPG` (foto navideña); conviene reemplazarla por una foto de catálogo neutra.

## 2026-09-02 - Regularización visual del storefront

- Rama usada: `feature/storefront-style-regularization`.
- Objetivo: unificar el storefront con el lenguaje de Home y Tienda (cream, oro, costura dashed, Playfair) y eliminar la piel gris `store-neutral-shell`.
- Archivos principales: `globals.css`, layout store, `editorial.tsx`, Home/Tienda, nav/footer/drawer, PDP, funnel (cart/checkout/auth/account), about/contact/help.
- Cambios realizados:
  - Tokens de marca alineados a Home (`--color-ink`, `--color-stitch-line`, `--color-panel`, CTAs craft/ghost-gold/ML).
  - `.ui-eyebrow` en oro; una sola piel cream en `(store)`.
  - Home tokenizado sin rediseño; CTA “Conoce el taller” apunta a `/experiencias#atelier`; cards Home reutilizan `ProductCard`.
  - Chrome, ficha, carrito, checkout, auth, pedidos, favoritos y páginas de ayuda sin bordes `#deded9`.
- Validaciones: `npm run type-check` OK; `npm run test` OK (vitest --run).
- Pendientes: verificación visual en browser (1440 / 390); admin fuera de alcance.
- Riesgos: `.ui-eyebrow` dorado también aparece en admin si usa esa clase.

## 2026-07-15 - Experiencia editorial para la tienda

- Rama usada: `codex/collection-editorial-experience`.
- Objetivo: dar al catálogo la personalidad artesanal del Home y reemplazar la URL anglosajona por `/tienda`.
- Cambios realizados:
  - `/tienda` pasa a ser la ruta canónica con metadata y sitemap propios.
  - `/collection` redirige permanentemente a `/tienda`, conservando query strings.
  - Hero compacto con categorías visuales dinámicas, señales handmade y compra segura.
  - Filtros, búsqueda y orden presentados como mesa de selección del atelier.
  - Bloque editorial “Hecho a mano en Chile” integrado después de los primeros productos.
  - Guía final de talla, personalidad y compra protegida para apoyar conversión y SEO.
  - Enlaces internos, emails y navegación actualizados a la nueva ruta.
- Validaciones:
  - `npm run type-check`.
  - `npm run test` — 26 archivos, 299 tests.
  - `npm run build` — compilación de producción correcta y rutas `/tienda` y `/collection` registradas.
  - `git diff --check` y Prettier focalizado en los archivos nuevos.
  - Revisión responsive en navegador a 1440 px y 390 px, sin desborde horizontal.
  - Verificación HTTP: Home, tienda y Auth responden 200; `/collection` responde 308 y conserva filtros.
  - `npm run lint` global continúa bloqueado por 89 archivos preexistentes fuera de formato; no se aplicó un formateo masivo ajeno a esta fase.
- Riesgos: los enlaces externos antiguos continúan funcionando mediante 308; no se elimina la ruta histórica.

## 2026-07-15 - Catálogo premium con compra en Mercado Libre

- Rama usada: `codex/mercadolibre-catalog-flow`.
- Objetivo: convertir Mercado Libre en el canal exclusivo de productos publicados y reservar el checkout propio para productos sin publicación.
- Archivos principales: resolución y validación Mercado Libre, catálogo/Home, cards y ficha, admin de productos, APIs de carrito/órdenes y documentación operativa.
- Cambios realizados:
  - URL oficial válida determina el canal sin exigir item ID ni estado manual.
  - Cards, destacados y ficha presentan CTA y comunicación de confianza integrados.
  - Productos Mercado Libre quedan fuera del carrito; los carritos anónimos persistidos se revalidan al hidratar y las órdenes los rechazan nuevamente como última barrera.
  - Admin muestra y filtra “Publicado en Mercado Libre”/“Sin publicación”, conservando datos durante ediciones parciales.
  - El carrito global permanece oculto hasta contener productos de compra directa.
  - La revisión móvil corrigió el desborde de búsqueda/orden del catálogo y añadió el estado vacío del filtro de Mercado Libre en el admin.
  - Productos Mercado Libre ya no muestran stock, talla, color ni cantidad locales; el precio queda identificado como referencial hasta implementar OAuth.
- Migración: la restricción antigua que exigía URL e item ID cuando el estado técnico era ACTIVE fue eliminada en Supabase producción mediante la migración `allow_url_only_mercado_libre_listing` y verificada con `constraint_exists = false`.
- Validaciones:
  - `npm run type-check`.
  - `npm run test` — 25 archivos, 298 tests.
  - `npm run build` — compilación de producción correcta.
  - Prettier focalizado sobre todos los archivos modificados y `git diff --check`.
  - Revisión responsive en navegador de catálogo, ficha directa, navbar y filtro del admin, sin errores de render ni desborde horizontal.
  - `npm run lint` global no queda verde por 64 archivos preexistentes fuera de formato; los archivos de esta fase sí pasan Prettier.
- Integraciones verificadas: proyecto Supabase `Harrysboutique` saludable y proyecto Vercel `harrysboutique` con último deployment de producción `READY`. No existen variables Mercado Libre en los archivos de entorno locales.
- Pendientes: registrar una aplicación en Mercado Libre, configurar OAuth en Vercel y luego sincronizar precio, stock exacto, variaciones y estado con caché local. Órdenes, preguntas y administración de publicaciones continúan fuera de esta entrega.
- Riesgos: el stock público de Mercado Libre es referencial; no debe mostrarse ni persistirse como cantidad exacta. Cada entorno distinto de producción debe ejecutar su migración.

## 2026-07-13 - Home content data layer and Admin connection

- Rama usada: `codex/home-content-admin`.
- Objetivo: conectar el contenido comercial del Home con datos reales sin
  modificar su composición visual.
- Archivos principales:
  - `prisma/schema.prisma`
  - `prisma/migrations/20260713130000_add_home_content_management/migration.sql`
  - `src/lib/home-content.ts`
  - `src/components/store/home-editorial-sections.tsx`
  - `src/app/(store)/page.tsx`
  - `src/app/(admin)/admin/home/page.tsx`
  - `src/components/admin/home-content-manager.tsx`
  - `src/app/api/admin/home-content/route.ts`
  - `src/lib/instagram-automation.ts`
  - `src/app/api/instagram/posts/manual/route.ts`
- Cambios realizados:
  - Categorías del Home usan `Category` con metadatos de imagen, destino,
    visibilidad y orden.
  - Productos destacados usan `HomeProductSelection`, filtrando activos y con
    stock; existe fallback a best sellers reales.
  - Instagram usa `InstagramPost` extendido con URL pública, alt, caption,
    likes manuales, visibilidad y orden.
  - Testimonios usan `Testimonial` existente, solo activos y APPROVED.
  - Se añadió `/admin/home` y un endpoint protegido para administrar estos datos.
  - Las imágenes estáticas protegidas de Nuestra Historia y Harry's Atelier se
    mantienen en código, sin configuración Admin.
- Migración:
  - Aplicada con `npm run db:migrate:deploy` sobre la base configurada.
  - No elimina datos; inicializa las categorías existentes visibles en Home.
- Validaciones:
  - `npm run type-check`.
  - `npm run test` — 24 archivos, 284 tests.
  - `npm run build` — incluye `/admin/home` y `/api/admin/home-content`.
- Pendientes:
  - Completar UI específica para bloques de productos por categoría y creación
    directa de nuevas categorías desde `/admin/home`.
  - Resolver `prisma generate` normal bloqueado por `EPERM` del motor Windows;
    `--no-engine` generó correctamente el cliente tipado.

## 2026-07-13 - SimplificaciÃ³n del recorrido comercial

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo: retirar Experiencias del producto principal y reforzar las pÃ¡ginas
  necesarias de marca y soporte.
- Cambios realizados:
  - Se eliminÃ³ Experiencias del Navbar, del menÃº de categorÃ­as y del Footer.
  - La ruta `/experiencias` conserva compatibilidad y redirige a `/tienda`.
  - Se eliminaron los componentes exclusivos de esa pÃ¡gina que quedaron sin
    uso.
  - Las llamadas a personalizaciÃ³n ahora llevan a Contacto; accesos de perfil y
    favoritos llevan a ColecciÃ³n, Contacto o Novedades.
  - Contacto adopta `ui-container`, `ui-card`, `Input`, `Textarea` y `Button`.
  - Nosotros adopta contenedores, cards y botones del Design System para una
    composiciÃ³n mÃ¡s cercana al lenguaje de Home.
- Validaciones:
  - `npm run type-check`.
  - `npm run test` â€” 24 archivos, 284 tests.
  - `npm run build`.
  - `git diff --check`.
- Resultado: el recorrido pÃºblico queda mÃ¡s enfocado en compra, confianza,
  historia y contacto, sin romper enlaces antiguos.
- Pendientes: siguiente pasada sobre catÃ¡logo/producto, carrito/checkout y
  pruebas visuales responsive de Contacto y Nosotros.

## 2026-07-13 - Navbar indicator transition fix

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo: corregir el salto del indicador discontinuo al navegar de Home a
  Tienda.
- Archivos modificados:
  - `harrys-boutique-next/src/components/store/navbar.tsx`
  - `harrys-boutique-next/src/components/store/home-editorial-hero.tsx`
- Causa: Home montaba una instancia independiente de `Navbar` dentro del hero,
  mientras el resto de rutas montaba otra desde el layout. `layoutId` no podÃ­a
  interpolar entre instancias distintas.
- SoluciÃ³n:
  - Se eliminÃ³ el Navbar duplicado del hero.
  - El layout mantiene una Ãºnica instancia persistente.
  - El Navbar calcula su modo overlay con la ruta actual y conserva el mismo
    indicador Framer Motion para que pueda deslizarse entre enlaces.
- Validaciones:
  - `npm run type-check`.
  - `git diff --check`.
  - Build y tests de la fase anterior permanecen correctos.
- Pendiente: repetir la prueba visual de navegaciÃ³n cuando el navegador local
  vuelva a exponer la pestaÃ±a interactiva.

## 2026-07-13 - Admin wizard modal and control migration

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo: continuar la migraciÃ³n de superficies Admin que todavÃ­a usaban
  overlays, botones y paneles independientes.
- Archivos modificados:
  - `harrys-boutique-next/src/components/admin/product-wizard/index.tsx`
  - `harrys-boutique-next/src/components/admin/product-wizard/modals/error-modal.tsx`
  - `harrys-boutique-next/src/components/admin/product-wizard/modals/success-modal.tsx`
  - `harrys-boutique-next/src/components/admin/global-search.tsx`
- Cambios realizados:
  - El wizard usa paneles, botones, estados y progreso con tokens de marca.
  - Los modales de error y éxito sustituyen superficies y botones aislados por
    primitives compatibles, manteniendo las clases legacy solo como alias para
    tests y la capa de compatibilidad visual.
  - La búsqueda global usa overlay cÃ¡lido, panel de marca y semÃ¡ntica de dialog.
- Validaciones:
  - `npm run type-check`.
  - `npm run test` â€” 24 archivos, 284 tests.
  - `git diff --check`.
- Resultado: la fase queda estable sin cambios en lÃ³gica de negocio,
  persistencia ni permisos.
- Pendientes: migrar los pasos internos del wizard y los restantes managers de
  contenido Admin; hacer la revisiÃ³n visual autenticada por viewport.

## 2026-07-13 - Full viewport fix and legacy controls normalization

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo: corregir el ancho incompleto visible en Home y continuar la
  normalizaciÃ³n de controles globales y navegaciÃ³n mÃ³vil.
- Archivos modificados:
  - `harrys-boutique-next/src/app/(store)/layout.tsx`
  - `harrys-boutique-next/src/app/globals.css`
  - `harrys-boutique-next/src/components/store/navbar.tsx`
  - `harrys-boutique-next/src/components/ui/design-system.tsx`
- Cambios realizados:
  - Se restaurÃ³ el contrato de padding del layout de tienda para que los
    mÃ¡rgenes negativos editoriales de Home alcancen todo el viewport.
  - Se normalizaron inputs, selects y textareas con tokens de marca, alturas,
    radios y focus visible.
  - El menÃº mÃ³vil ahora tiene semÃ¡ntica de dialog, cierre con Escape y overlay
    cÃ¡lido; tambiÃ©n restaura el scroll del documento al cerrar.
- Validaciones:
  - Navegador local: viewport de 1235px; `main` y hero ocupan 1220px hasta el
    borde visible, sin bandas laterales.
  - `npm run type-check`, `npm run test`, `npm run build` y `git diff --check`.
- Resultado: Home a ancho completo y build de producciÃ³n correcto.
- Pendientes: migrar modales del wizard Admin y formularios legacy; completar
  revisiÃ³n responsive autenticada; resolver Prettier y auditar dependencias en
  una fase separada.
- Riesgos: la validaciÃ³n visual autenticada requiere sesiones y datos
  representativos; no se alterÃ³ lÃ³gica de negocio ni persistencia.

Registro de avance del trabajo en este repositorio. La aplicacion activa esta
en `harrys-boutique-next/`.

## 2026-05-21 - P1 Preventa Co-Creada, Club Y Comunidad

- Rama usada: `codex/pet-culture-experience`.
- Objetivo de la fase: sumar mecanismos de recurrencia, comunidad y FOMO dentro
  de `Harry's World` sin migraciones ni dependencias nuevas.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/lib/pet-experience.ts`
  - `harrys-boutique-next/src/components/store/pet-experience-page-client.tsx`
- Cambios realizados:
  - Se agrego una votacion local de preventa co-creada para conceptos de drops
    inspirados en anime, gaming y k-pop.
  - Se agrego una seccion de desafios virales con Mascota del Mes, Matching
    Domingo y Unboxing Ritual.
  - Se agrego una seccion de Club Harry's con niveles de membresia, beneficios y
    CTA hacia el perfil.
  - Se estructuraron los contenidos nuevos en `pet-experience.ts` para que una
    futura fase pueda moverlos a admin sin rehacer la UI.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npx prettier --check` sobre los archivos tocados.
  - Verificacion HTTP local de `/experiencias` y Home.
  - `npm run test`.
  - `npm run build`.
  - `npm run lint`.
- Resultado:
  - Type-check y formato focalizado pasaron.
  - `/experiencias` y Home respondieron HTTP 200.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa.
  - `npm run lint` sigue fallando por 34 archivos preexistentes fuera de formato
    que no pertenecen a esta fase.
- Pendientes:
  - Persistir votos, desafios y membresia en base de datos si se aprueba la
    experiencia.
  - Crear moderacion/admin para UGC antes de aceptar fotos reales de clientes.
- Riesgos detectados:
  - La votacion es una simulacion local con `localStorage`; no representa demanda
    real hasta tener persistencia y control anti-abuso.

## 2026-05-21 - P1 Tracking Post-Compra Con Historia

- Rama usada: `codex/pet-culture-experience`.
- Objetivo de la fase: elevar la experiencia post-compra con una narrativa de
  tracking que use los datos existentes de pedidos sin tocar el modelo de base
  de datos.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/components/store/order-story-tracker.tsx`
  - `harrys-boutique-next/src/components/store/orders-list.tsx`
- Cambios realizados:
  - Se agrego un componente reutilizable de "Tracking con historia" para
    pedidos.
  - El detalle de cada pedido ahora muestra una mini aventura: pedido recibido,
    preparando el look, camino a casa y look entregado.
  - Se integraron courier, numero de seguimiento, fechas disponibles y alerta de
    pago pendiente o fallido.
  - Se agrego un estado respetuoso para pedidos cancelados.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npx prettier --check` sobre los archivos tocados.
  - `npm run test`.
  - `npm run build`.
  - `npm run lint`.
- Resultado:
  - Type-check y formato focalizado pasaron.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa.
  - `npm run lint` sigue fallando por 34 archivos preexistentes fuera de formato
    que no pertenecen a esta fase.
- Pendientes:
  - Conectar estados de tracking mas ricos cuando se agregue integracion real
    con operador logistico.
  - Agregar vista publica de tracking por token seguro si se decide compartir el
    avance fuera del perfil.
- Riesgos detectados:
  - La narrativa depende de los estados actuales del pedido; no reemplaza un
    tracking logistico real.

## 2026-05-21 - P1 HarryCoins Y Misiones

- Rama usada: `codex/pet-culture-experience`.
- Objetivo de la fase: agregar una capa inicial de gamificacion y loyalty sobre
  la experiencia pet-fashion sin crear aun un modelo persistente.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/lib/pet-experience.ts`
  - `harrys-boutique-next/src/components/store/pet-loyalty-panel.tsx`
  - `harrys-boutique-next/src/components/store/pet-experience-page-client.tsx`
  - `harrys-boutique-next/src/components/store/profile-page-client.tsx`
- Cambios realizados:
  - Se agregaron misiones de comunidad con recompensas en HarryCoins.
  - Se agregaron niveles `Fan`, `Muse`, `Icon` y `Legend` con progreso visual.
  - Se creo un panel reutilizable de loyalty para `/experiencias` y perfil.
  - El quiz de estilo guarda resultado en `localStorage` para que el perfil pueda
    marcar la mision como completada.
  - El perfil calcula misiones completadas segun pasaporte, cumpleanos, quiz,
    foto de perfil y direccion guardada.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npx prettier --check` sobre los archivos tocados.
  - `npm run test`.
  - `npm run build`.
  - `npm run lint`.
  - Verificacion HTTP local de `/experiencias`.
- Resultado:
  - Type-check, formato focalizado, tests y build pasaron.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa.
  - `/experiencias` respondio HTTP 200.
  - `npm run lint` sigue fallando por 35 archivos preexistentes fuera de formato
    que no pertenecen a esta fase.
- Pendientes:
  - Persistir HarryCoins y misiones en base de datos cuando se defina la regla de
    negocio definitiva.
  - Agregar eventos reales para UGC, compra, reviews y referidos.
- Riesgos detectados:
  - Los HarryCoins actuales son una representacion de UX calculada desde estado
    local y datos existentes; todavia no son saldos transaccionales.

## 2026-05-21 - P0 Experiencia Pet-Fashion Y Comunidad

- Rama usada: `codex/pet-culture-experience`.
- Objetivo de la fase: aterrizar el roadmap creativo en una primera experiencia
  publica y verificable sin migraciones grandes.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/app/(store)/page.tsx`
  - `harrys-boutique-next/src/app/(store)/experiencias/page.tsx`
  - `harrys-boutique-next/src/components/store/pet-culture-gateway.tsx`
  - `harrys-boutique-next/src/components/store/pet-experience-page-client.tsx`
  - `harrys-boutique-next/src/components/store/navbar.tsx`
  - `harrys-boutique-next/src/components/store/footer.tsx`
  - `harrys-boutique-next/src/components/store/product-info.tsx`
  - `harrys-boutique-next/src/components/store/profile-page-client.tsx`
  - `harrys-boutique-next/src/components/store/wishlist-page-client.tsx`
  - `harrys-boutique-next/src/lib/pet-experience.ts`
- Cambios realizados:
  - Se agrego la ruta publica `/experiencias` como "Harry's World" con quiz de
    estilo, shop by occasion, drops, atelier, UGC, birthday box y pack de
    adopcion.
  - Se agrego un bloque de entrada en Home hacia la nueva experiencia.
  - Se agregaron accesos desde navbar, footer, producto, wishlist y perfil.
  - Se agrego "Fit Lab" y CTA de Atelier en la ficha de producto.
  - Se transformo wishlist en una superficie de retorno con ideas de cumpleanos
    y fit check.
  - Se agrego un primer "Pasaporte Harry's" local en perfil para capturar
    mascota, talla, cumpleanos y personalidad sin tocar base de datos.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npx prettier --check` sobre los archivos tocados.
  - `npm run test`.
  - `npm run build`.
  - `npm run lint`.
  - Verificacion en navegador local de `/experiencias` y Home.
- Resultado:
  - Type-check, formato focalizado, tests y build pasaron.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa; `/experiencias` quedo como
    ruta estatica.
  - `/experiencias` cargo correctamente, el quiz cambio resultado a
    `Mini Royal` con progreso 100%, Home mostro el bloque `Harry's World` y no
    hubo errores de consola en esas vistas.
  - `npm run lint` sigue fallando por 35 archivos preexistentes fuera de formato
    que no pertenecen a esta fase.
- Pendientes:
  - Convertir pasaporte, puntos, drops y UGC a modelos persistentes cuando se
    valide el producto.
  - Crear admin editable para campañas/drops si esta experiencia queda aprobada.
- Riesgos detectados:
  - El pasaporte actual persiste en `localStorage`; no sincroniza entre
    dispositivos hasta una futura migracion.
  - La experiencia UGC aun es editorial/CTA; no hay carga ni moderacion de fotos
    de clientes en esta fase.
  - `npm run dev` no arranco por conflicto de contenedor Docker existente
    `harrys-postgres`; se verifico con `npx next dev --turbopack -p 3000`.

## 2026-05-17 - P1 Auditoria De Settings Admin

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: empezar a usar `AuditLog` en cambios administrativos de
  configuracion de tienda.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/app/api/settings/route.ts`
- Cambios realizados:
  - Se registra `settings.update` cuando un admin cambia valores reales.
  - Se guardan valores anteriores y nuevos por clave, IP y user-agent.
  - Se evita registrar valores grandes de contenido como `about_page_content`;
    solo se marca que cambiaron.
  - Se mantiene el upsert de settings dentro de una transaccion junto con el
    log de auditoria.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run lint`.
  - `npm run test`.
  - `npm run build`.
- Resultado:
  - Validaciones completas en verde.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa.
- Pendientes:
  - Extender auditoria a productos, cupones, inventario e Instagram settings en
    fases separadas.
- Riesgos detectados:
  - `AuditLog` aun no cubre productos, cupones, inventario ni settings externos
    de Instagram; esta fase solo cubre una superficie critica y acotada.

## 2026-05-17 - P1 Clientes Paginados Server-Side

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: mover la segmentacion y paginacion del admin de clientes
  desde memoria de Node hacia consultas SQL paginadas.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/app/(admin)/admin/customers/page.tsx`
  - `harrys-boutique-next/src/components/admin/customer-list.tsx`
- Cambios realizados:
  - Se reemplazo la carga completa de usuarios y ordenes por CTEs SQL con CLV,
    cantidad de pedidos, ultima orden, pedidos recientes y segmento.
  - Se aplican `search`, `segment`, `limit` y `offset` desde la base de datos.
  - Se preservan `search` y `segment` al paginar.
  - Se resetea `page` al cambiar filtros de segmento.
  - Se corrigieron textos con caracteres corruptos en metadata y tabla.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run lint`.
  - `npm run test`.
  - `npm run build`.
- Resultado:
  - Validaciones completas en verde.
  - `npm run test`: 22 archivos y 277 tests pasaron.
  - `npm run build`: compilacion productiva exitosa.
- Pendientes:
  - Continuar con el siguiente P1: auditoria de eventos `AuditLog` o filtros
    avanzados de pedidos.
- Riesgos detectados:
  - La consulta usa SQL especifico de PostgreSQL, consistente con Prisma/Postgres
    y Supabase, pero no portable a SQLite.

## 2026-05-17 - P1 Settings Tipados De Tienda

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: reemplazar la configuracion key-value libre del admin
  por definiciones tipadas y validacion server-side para ajustes operativos.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/app/(admin)/admin/settings/page.tsx`
  - `harrys-boutique-next/src/app/api/settings/route.ts`
  - `harrys-boutique-next/src/components/admin/settings-client.tsx`
  - `harrys-boutique-next/src/lib/commerce-settings.ts`
  - `harrys-boutique-next/src/lib/store-settings.ts`
- Cambios realizados:
  - Se agrego catalogo tipado de settings con grupos, defaults, tipos y limites.
  - Se corrigio el default de `shipping_fee` para usar el valor CLP productivo.
  - Se agrego validacion server-side para numeros, emails, URLs y booleanos.
  - Se preservo compatibilidad con `about_page_content`.
  - Se rehizo el formulario admin en secciones operativas: tienda, envios,
    contacto e integraciones.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run lint`.
  - `npm run test`.
  - `npm run build`.
- Resultado:
  - Validaciones completas en verde.
  - Se corrigio un error inicial de TypeScript en el tipo de `STORE_SETTING_MAP`
    ajustandolo a `ReadonlyMap<string, StoreSettingDefinition>`.
- Pendientes:
  - Commitear la fase.
- Riesgos detectados:
  - Esta fase no cambia el modelo de datos; mantiene `Settings` como key-value
    para evitar una migracion innecesaria en este punto.

## 2026-05-17 - SEO Tecnico Con Datos Estructurados

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: mejorar SEO tecnico con JSON-LD reutilizable para la
  tienda y para la pagina de preguntas frecuentes.
- Archivos modificados:
  - `WORK_LOG.md`
  - `harrys-boutique-next/src/app/layout.tsx`
  - `harrys-boutique-next/src/app/(store)/faq/page.tsx`
  - `harrys-boutique-next/src/lib/structured-data.ts`
- Cambios realizados:
  - Se agrego helper central para serializar JSON-LD de forma segura.
  - Se agregaron schemas `Organization` y `PetStore` en el layout raiz.
  - Se agregaron schemas `BreadcrumbList` y `FAQPage` en FAQ.
  - Se actualizo el copy de FAQ a español chileno y contenido mas claro para
    envios, pagos, cambios y tallas.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run lint`.
  - `npm run build`.
- Resultado:
  - Validaciones completas en verde.
- Pendientes:
  - Commitear la fase.
- Riesgos detectados:
  - Los datos de direccion siguen siendo conservadores: Arica, Chile, sin calle
    exacta ni telefono hasta que el negocio confirme datos publicos.

## 2026-05-17 - Scripts Operativos De Validacion

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: agregar scripts de validacion recomendados para hacer
  mas simple el flujo diario de calidad antes de nuevas fases.
- Archivos modificados:
  - `AGENTS.md`
  - `WORK_LOG.md`
  - `harrys-boutique-next/package.json`
- Cambios realizados:
  - Se agrego `npm run format` como alias explicito de Prettier write.
  - Se agrego `npm run check` para type-check, lint y tests sin build.
  - Se agrego `npm run audit` para `npm audit --omit=dev`.
  - Se actualizo `AGENTS.md` para reflejar los scripts reales.
- Validaciones ejecutadas:
  - `npm run check`.
  - `npm run audit`.
  - `npx prettier --check ..\AGENTS.md ..\WORK_LOG.md package.json`.
- Resultado:
  - Validaciones completas en verde: type-check, lint, 277 tests, audit y
    formato.
- Pendientes:
  - Commitear la fase.
- Riesgos detectados:
  - `format` y `lint:fix` hacen lo mismo; se mantiene por claridad operativa,
    no por necesidad tecnica.

## 2026-05-17 - Cierre P0 De Produccion, Pagos Y Chile

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: cerrar y commitear la unidad pendiente del plan P0/P1
  enfocada en produccion, MercadoPago, reservas de stock/cupones, contenido
  Chile/CLP y preparacion Supabase/Vercel.
- Archivos modificados:
  - `.gitignore`
  - `harrys-boutique-next/.env.example`
  - `harrys-boutique-next/.env.production.example`
  - `harrys-boutique-next/PRODUCTION_CHECKLIST.md`
  - `harrys-boutique-next/SUPABASE_VERCEL_DEPLOY.md`
  - `harrys-boutique-next/docker-compose.yml`
  - `harrys-boutique-next/package.json`
  - Rutas de pedidos, MercadoPago, reviews y admin orders.
  - Componentes de pedidos, checkout, emails y feedback de pago.
  - `harrys-boutique-next/src/lib/order-lifecycle.ts`
  - `harrys-boutique-next/src/lib/commerce.ts`
- Cambios realizados:
  - Se separo el estado funcional de orden del estado de pago en las rutas y UI
    admin.
  - Se agrego liberacion de reservas expiradas/fallidas y manejo idempotente de
    cupones.
  - Se agregaron datos operativos de envio, tracking y auditoria basica de
    pedidos.
  - Se corrigieron textos y moneda hacia Chile/CLP y se ajusto el costo de
    envio base.
  - Se documento el uso de `DATABASE_URL` pooler y `DIRECT_URL` directo para
    Supabase.
  - Se normalizo `.env.production.example` en ASCII para evitar caracteres
    corruptos.
- Validaciones ejecutadas:
  - `git diff --check`.
  - `npm run ci` desde `harrys-boutique-next/`, con type-check, lint, 277
    tests y build.
  - `npm audit --omit=dev`.
- Resultado:
  - Validaciones completas en verde.
  - `npm audit --omit=dev` reporto 0 vulnerabilidades.
- Pendientes:
  - Commitear solo los archivos reales de esta fase.
  - Continuar con la siguiente fase del plan en un commit separado.
- Riesgos detectados:
  - El worktree muestra muchos archivos modificados por fin de linea aunque el
    diff real de esta fase es mas acotado. Staging debe hacerse por archivos
    concretos.

## 2026-05-16 - Metodologia De Trabajo Del Proyecto

- Rama usada: `codex/docs-workflow-methodology`.
- Objetivo de la fase: crear una guia obligatoria de metodologia de trabajo y
  un registro de progreso para futuras fases del e-commerce.
- Archivos modificados:
  - `AGENTS.md`
  - `WORK_LOG.md`
- Cambios realizados:
  - Se documento el flujo general de trabajo por fases.
  - Se definio politica Git, ramas, commits convencionales y merge workflow.
  - Se definieron validaciones obligatorias antes de cerrar fases.
  - Se documento politica de seguridad, manejo de errores y criterios de
    calidad.
  - Se registro el stack real detectado desde `harrys-boutique-next/package.json`.
  - Se listaron scripts disponibles y scripts recomendados.
- Validaciones ejecutadas:
  - `npx prettier --check ..\AGENTS.md ..\WORK_LOG.md` desde
    `harrys-boutique-next/`.
  - `npm run ci` desde `harrys-boutique-next/`, que ejecuta
    `type-check`, `lint`, `test` y `build`.
- Resultado:
  - Documentacion base creada.
  - Validaciones completas en verde: Prettier, TypeScript, lint, 277 tests y
    build de Next.js.
- Pendientes:
  - Mantener los cambios funcionales previos fuera del commit de esta fase.
  - Evaluar en una fase posterior si conviene agregar scripts `audit`,
    `format` y `check`.
- Riesgos detectados:
  - La rama fue creada desde `main` con muchos cambios previos sin commitear de
    la fase de produccion/pagos. El commit de esta fase debe incluir solo
    documentacion para no mezclar alcances.

## 2026-07-13 - Seed Reproducible Contra Supabase

- Rama usada: `codex/seed-supabase-bootstrap`.
- Objetivo de la fase: dejar un seed reproducible para poblar Supabase con
  admin, categorias y productos base.
- Archivos modificados:
  - `harrys-boutique-next/package.json`
  - `harrys-boutique-next/scripts/seed-supabase.mjs`
  - `WORK_LOG.md`
- Cambios realizados:
  - Se agrego el script `db:seed` para ejecutar el seed desde `npm`.
  - Se configuro `prisma.seed` para compatibilidad con `prisma db seed`.
  - Se creo un seed idempotente contra Supabase que hace upsert de admin,
    categorias y productos base.
  - Se resetean las variantes de los productos semilla en cada corrida para
    mantener el estado reproducible.
- Validaciones ejecutadas:
  - `npm run db:seed`
- Resultado:
  - Seed funcional y repetible contra Supabase.
  - La base queda con admin `admin@harrys-boutique.com`, categorias `Perros`
    y `Gatos`, y tres productos iniciales.
- Pendientes:
  - Definir si se quieren mas productos semilla o solo usar este seed como base
    minima.
- Riesgos detectados:
  - El seed usa una contraseña por defecto si `ADMIN_PASSWORD` no se define.
    Conviene sobrescribirla en entornos compartidos o de produccion.

## 2026-07-13 - Seed Real Desde Docker Local

- Rama usada: `codex/seed-supabase-bootstrap`.
- Objetivo de la fase: reemplazar el bootstrap minimo por un sync real del
  catalogo local contra Supabase.
- Archivos modificados:
  - `harrys-boutique-next/scripts/seed-supabase.mjs`
  - `WORK_LOG.md`
- Cambios realizados:
  - El seed ahora lee desde el Postgres local del Docker activo por defecto.
  - Se copian `categories`, `users` y `products` con sus IDs originales.
  - Se preservan passwords hashed, roles, imagenes, tallas, colores y slugs del
    catalogo real.
  - Se mantiene el admin funcional `admin@harrys-boutique.com` para login
    inmediato.
  - Se elimino la salida de password en consola.
- Validaciones ejecutadas:
  - `npm run db:seed`
- Resultado:
  - Supabase quedo sincronizado con 3 categorias, 15 usuarios y 13 productos
    del Docker local.
  - El seed es repetible mientras exista la fuente local o se defina
    `SOURCE_DATABASE_URL`.
- Pendientes:
  - Extender el import a tablas de contenido extra si se quiere clonar el
    entorno completo.
- Riesgos detectados:
  - Si el Docker local no esta disponible, el seed necesita
    `SOURCE_DATABASE_URL` para apuntar a otra fuente valida.

## 2026-07-13 - Seed Desacoplado Del Docker

- Rama usada: `codex/seed-supabase-bootstrap`.
- Objetivo de la fase: dejar de depender del Docker local como fuente de seed
  y usar un snapshot versionado en el repo.
- Archivos modificados:
  - `harrys-boutique-next/scripts/seed-snapshot.json`
  - `harrys-boutique-next/scripts/seed-supabase.mjs`
  - `WORK_LOG.md`
- Cambios realizados:
  - Se congelo el catalogo local en `scripts/seed-snapshot.json`.
  - El seed ahora lee ese snapshot por defecto y ya no requiere Docker para
    poblar Supabase.
  - Se mantuvo el admin funcional para acceso inmediato al panel.
- Validaciones ejecutadas:
  - `npm run db:seed`
- Resultado:
  - Supabase puede repoblarse sin levantar Docker.
  - El snapshot contiene 3 categorias, 15 usuarios y 13 productos reales del
    entorno local original.
- Pendientes:
  - Si el catalogo cambia, refrescar el snapshot con una exportacion nueva.
- Riesgos detectados:
  - El snapshot refleja el estado capturado hoy; si se quiere verdad historica
    de otras tablas no copiadas, hace falta exportarlas aparte.

## 2026-07-13 - Auth Prod Fix

- Rama usada: `main`.
- Objetivo de la fase: eliminar el `503` de registro en produccion cuando
  Upstash no esta disponible y dejar claro el problema de conexion a Supabase
  en login.
- Archivos modificados:
  - `harrys-boutique-next/src/lib/rate-limiter.ts`
  - `harrys-boutique-next/src/lib/api-utils.ts`
  - `harrys-boutique-next/src/lib/__tests__/rate-limiter.test.ts`
  - `WORK_LOG.md`
- Cambios realizados:
  - `getRateLimitState` ahora cae al limiter local si Upstash no esta
    configurado, incluso en produccion.
  - `protectMutation` deja de devolver `503` solo por falta de Upstash.
  - Se actualizo la prueba para reflejar el fallback local en produccion.
- Validaciones ejecutadas:
  - `npx vitest --run src/lib/__tests__/rate-limiter.test.ts`
  - `npm run type-check`
- Resultado:
  - Registro deja de bloquearse por el rate limiter distribuido ausente.
  - El login sigue dependiendo de que `DATABASE_URL` apunte al pooler correcto
    de Supabase y que Supabase acepte la conexion.
- Pendientes:
  - Corregir `DATABASE_URL` en Vercel si apunta al host directo o si el password
    no esta URL-encoded.
- Riesgos detectados:
  - El fallback local no es distribuido; si el trafico sube mucho, conviene
    reinstalar Upstash en cuanto se pueda.

## 2026-07-13 - Design System Visual Audit Phase 1

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo de la fase: establecer fundaciones visuales comunes y eliminar la
  segunda paleta fría que aparecía en tienda, cuenta y Admin.
- Archivos modificados:
  - `harrys-boutique-next/src/app/globals.css`
  - `harrys-boutique-next/src/app/layout.tsx`
  - `harrys-boutique-next/src/app/(store)/layout.tsx`
  - `harrys-boutique-next/src/app/(admin)/layout.tsx`
  - `harrys-boutique-next/src/components/ui/design-system.tsx`
  - Componentes de navegación, catálogo, carrito, cuenta y clientes Admin.
- Cambios realizados:
  - Se añadieron tokens de controles, focus, contenedores y dimensiones.
  - Se añadieron primitives de Button, Input, Select, Card, Badge y EmptyState.
  - Se unificó la tipografía global en el elemento `html`.
  - Se normalizaron layouts de tienda y Admin con contenedor compartido.
  - Se añadió una capa de compatibilidad para que utilidades legacy rendericen
    la paleta cálida de Harry's Boutique durante la migración incremental.
  - Se migraron estados vacíos, paginación, carrito, perfil, navegación Admin y
    segmentos de clientes a primitives/tokens de marca.
- Validaciones ejecutadas:
  - `npm run type-check`.
- Resultado:
  - TypeScript pasa correctamente.
  - La Fase 1 queda estable para continuar con componentes globales y páginas.
- Pendientes:
  - Migrar completamente Navbar, Footer, Checkout y superficies Admin.
  - Ejecutar tests, lint y build después de las siguientes fases.
- Riesgos detectados:
  - La capa de compatibilidad reduce la fragmentación visual, pero debe retirarse
    gradualmente para eliminar clases legacy del código fuente.

## 2026-07-13 - Design System Visual Audit Phase 2

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo de la fase: extender la identidad a navegación, catálogo, carrito,
  checkout, cuenta y primeras superficies operativas de Admin.
- Archivos modificados:
  - `harrys-boutique-next/src/components/store/navbar.tsx`
  - `harrys-boutique-next/src/components/store/product-grid.tsx`
  - `harrys-boutique-next/src/components/store/search-input.tsx`
  - `harrys-boutique-next/src/components/store/sort-select.tsx`
  - `harrys-boutique-next/src/components/store/checkout-progress.tsx`
  - `harrys-boutique-next/src/components/store/cart-page-client.tsx`
  - `harrys-boutique-next/src/components/store/profile-page-client.tsx`
  - `harrys-boutique-next/src/components/admin/navbar.tsx`
  - `harrys-boutique-next/src/components/admin/sidebar.tsx`
  - Encabezados de Dashboard, Productos y Clientes Admin.
- Cambios realizados:
  - Se reemplazaron botones, paginación, búsqueda, ordenamiento y empty states
    por primitives/tokens compartidos.
  - Se normalizaron estados de navegación de cuenta y Admin.
  - Se mejoró la semántica del progreso de checkout con navegación accesible.
  - Se ajustaron encabezados operativos para compartir la jerarquía editorial.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run test` — 24 archivos, 284 tests.
  - `npm run build`.
  - `git diff --check`.
  - `npm run lint` — continúa bloqueado por 43 archivos preexistentes fuera de
    esta fase.
- Resultado:
  - Build, TypeScript y tests permanecen estables.
  - La paleta fría legacy ya no domina visualmente las superficies migradas.
- Pendientes:
  - Completar migración de Footer, Checkout completo, CRUD Admin, modales y
    tablas restantes.
  - Reducir progresivamente la capa de compatibilidad y limpiar las clases
    legacy del código fuente.
- Riesgos detectados:
  - La auditoría visual final en navegador con sesiones autenticadas sigue
    siendo necesaria para validar responsive, modales y datos reales.

## 2026-07-13 - Design System Visual Audit Phase 3

- Rama usada: `codex/ui-design-system-audit`.
- Objetivo de la fase: completar la segunda pasada sobre Footer, Cart Drawer,
  checkout, tablas Admin y componentes de estados/modales.
- Archivos modificados:
  - `harrys-boutique-next/src/components/store/footer.tsx`
  - `harrys-boutique-next/src/components/store/cart-drawer.tsx`
  - `harrys-boutique-next/src/components/store/checkout-page-client.tsx`
  - `harrys-boutique-next/src/components/admin/hero-manager.tsx`
  - `harrys-boutique-next/src/components/admin/product-list.tsx`
  - `harrys-boutique-next/src/components/admin/order-list.tsx`
  - `harrys-boutique-next/src/components/admin/coupon-list.tsx`
  - `harrys-boutique-next/src/components/ui/design-system.tsx`
  - `harrys-boutique-next/src/app/globals.css`
- Cambios realizados:
  - Footer usa el contenedor y botones del Design System.
  - Cart Drawer usa overlay, dialog semantics, focus labels y botones de marca.
  - Checkout reutiliza el campo global y mantiene estados de dirección/pago.
  - Tablas de productos y cupones usan el wrapper responsive compartido.
  - Hero Admin deja de usar el gradiente purple/pink y adopta el acento de marca.
  - Se añadieron `Textarea`, `FormField`, `ModalShell` y `StatusBadge`.
  - Se mapearon gradientes y bordes legacy restantes hacia la paleta cálida.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run test` — 24 archivos, 284 tests.
  - `npm run build`.
  - `git diff --check`.
  - `npm run lint` — quedan 40 archivos legacy sin formato.
- Resultado:
  - Build, TypeScript y tests pasan después de esta fase.
  - Las superficies globales y operativas principales ya no muestran la paleta
    fría como lenguaje visual dominante.
- Pendientes:
  - Limpieza final de clases legacy en formularios Admin y wizard.
  - Revisión visual en navegador con sesiones autenticadas y viewports reales.
  - Resolver las 40 advertencias Prettier y las vulnerabilidades de `npm audit`
    en una fase separada para no introducir upgrades breaking sin revisión.
- Riesgos detectados:
  - El `ModalShell` define el contrato visual y semántico, pero los modales
    legacy todavía deben migrarse uno por uno para aprovecharlo completamente.

## 2026-07-13 - Home Content Management Phase 2

- Rama usada: `codex/home-content-admin`.
- Objetivo de la fase: completar la administración de categorías, productos por
  categoría e Instagram sin alterar la composición visual del Home.
- Archivos principales modificados:
  - `harrys-boutique-next/prisma/schema.prisma`
  - `harrys-boutique-next/prisma/migrations/20260713130000_add_home_content_management/migration.sql`
  - `harrys-boutique-next/src/lib/home-content.ts`
  - `harrys-boutique-next/src/app/(store)/page.tsx`
  - `harrys-boutique-next/src/components/store/home-editorial-sections.tsx`
  - `harrys-boutique-next/src/app/(admin)/admin/home/page.tsx`
  - `harrys-boutique-next/src/components/admin/home-content-manager.tsx`
  - `harrys-boutique-next/src/app/api/admin/home-content/route.ts`
  - `harrys-boutique-next/src/components/admin/instagram-manager.tsx`
- Cambios realizados:
  - Las colecciones, productos destacados, Instagram y testimonios ya leen
    contenido real desde Prisma con fallbacks de catálogo válidos.
  - Se añadió administración de bloques por categoría con modo automático o
    manual, máximo, orden y visibilidad.
  - Se añadió alta de categorías desde el módulo de Home y edición de sus
    metadatos de portada.
  - Las mutaciones requieren sesión Admin, rate limit y validación Zod; la
    selección manual valida que los productos pertenezcan a la categoría y
    estén activos.
  - Visítanos conserva contenido en código y dejó de mostrar placeholders de
    desarrollo.
- Validaciones ejecutadas:
  - `npx prisma generate --no-engine`.
  - `npm run db:migrate:deploy` — migración aplicada correctamente al entorno
    configurado.
  - `npm run type-check`.
  - `npm run test` — 24 archivos, 284 tests.
  - `npm run build`.
  - `git diff --check`.
- Resultado:
  - La fase de conexión de datos y administración queda implementada y el
    proyecto compila.
- Pendientes:
  - Falta una verificación visual autenticada del nuevo panel en navegador.
  - `prisma generate` normal sigue bloqueado por un archivo de motor retenido
    por otro proceso de Windows; se usó `--no-engine` sin modificar lógica.
  - Lint/Prettier global mantiene advertencias legacy fuera de esta fase.
- Riesgos detectados:
  - Los bloques por categoría ya están disponibles para el Home, pero no se
    añadió una nueva sección visual porque el alcance exige conservar la
    estructura editorial actual.

## 2026-07-13 - Home Content Management Phase 3

- Rama usada: `codex/home-content-admin`.
- Objetivo de la fase: permitir seleccionar imágenes locales desde el Admin para
  las portadas de Colecciones.
- Archivos modificados:
  - `harrys-boutique-next/src/components/admin/home-content-manager.tsx`
  - `harrys-boutique-next/src/components/store/home-editorial-sections.tsx`
- Decisión de almacenamiento:
  - Las imágenes no se guardan en Git ni como binarios en Supabase.
  - Se reutiliza `POST /api/upload`, protegido para Admin, con Vercel Blob.
  - Supabase conserva únicamente la URL pública en `Category.homeImage`.
  - El selector valida JPG, PNG y WEBP hasta 5 MB; muestra vista previa y
    permite reemplazar la URL antes de guardar la categoría.
- Validaciones ejecutadas:
  - `npm run build`.
  - `npm run type-check`.
  - `npm run test` — 24 archivos, 284 tests.
- Resultado:
  - El flujo de carga y vista previa queda integrado sin alterar el diseño del
    Home.

## 2026-07-13 - Home Placeholder Cleanup

- Rama usada: `codex/home-content-admin`.
- Objetivo: eliminar textos de placeholder visibles y evitar que se dibujen
  sobre imágenes reales.
- Archivo modificado:
  - `harrys-boutique-next/src/components/store/home-editorial-sections.tsx`
- Resultado:
  - Las imágenes reales se renderizan directamente desde `Placeholder`.
  - Los fallbacks sin imagen conservan solo el fondo visual, sin “IMAGEN
    PENDIENTE” ni textos de desarrollo.
- Validaciones: `npm run type-check`, `npm run build`, `npm run test` y
  `git diff --check` correctos.

## 2026-07-16 - Neutralización editorial de páginas interiores

- Rama usada: `codex/editorial-neutralization`.
- Objetivo: reducir la acumulación de crema, rosa y dorado fuera del Home para
  recuperar contraste y una percepción más sobria y profesional.
- Cambios realizados:
  - El shell público interior usa fondo gris marfil, superficies blancas,
    bordes neutros y eyebrows gris cálido.
  - El Home restablece explícitamente sus tokens cálidos originales y conserva
    su composición sin cambios visuales.
  - FAQ, Envíos y Devoluciones reemplazan paneles teñidos por tarjetas blancas;
    Mercado Libre conserva el amarillo solo como icono y filete de identificación.
  - Carrito y Favoritos usan estados editoriales blancos con sombras neutras.
  - Contacto y Nosotros mantienen sus fotografías y tipografía, pero reducen
    fondos crema, rosa y radios excesivos.
  - Footer y drawer del carrito pasan a superficies blancas y neutrales.
- Revisión visual:
  - Home, Tienda, producto Mercado Libre, FAQ, carrito, Contacto y Nosotros.
  - Viewports de 375 y 1280 px sin overflow, pantallas vacías ni overlays.
  - El único 404 detectado corresponde al `favicon.ico` preexistente.
- Validaciones:
  - `npx next typegen`.
  - `npm run type-check`.
  - `npm run test`: 29 archivos y 308 pruebas.
  - `npm run build`.
  - `git diff --check`.
  - Los archivos intervenidos pasan Prettier.
  - `npm run lint` conserva advertencias de formato preexistentes en 112
    archivos ajenos a esta fase.
- Resultado: la identidad handmade se conserva mediante tipografía, fotografía
  y pequeños acentos; las superficies interiores dejan de competir con el
  producto y el contenido.

## 2026-07-16 - Confianza y postventa según canal de compra

- Rama usada: `codex/channel-trust-postsale`.
- Objetivo: separar con claridad la compra y postventa de productos publicados
  en Mercado Libre y productos de compra directa o personalizada en Harry's.
- Cambios realizados:
  - FAQ, Envíos y Devoluciones comparten contenido tipado por canal y una
    presentación editorial coherente con Home y Tienda.
  - FAQ y JSON-LD se generan desde la misma fuente; los plazos y el umbral de
    envío directo se leen desde la configuración vigente.
  - La política directa informa 10 días de retracto para productos estándar y
    seis meses de garantía legal; los encargos personalizados informan sus
    condiciones antes de confirmar el pedido.
  - Footer, checkout, Favoritos, Perfil, Experiencias, seguimiento y carrito
    usan mensajes neutrales o específicos del canal, sin promesas universales.
  - Los productos de Mercado Libre omiten `availability` en los datos
    estructurados hasta contar con sincronización real de stock.
  - Se eliminan `USPSection` y `OurPolicy`, que no tenían referencias y
    conservaban promesas obsoletas.
  - Se añadió la migración idempotente
    `20260716120000_normalize_store_email`, limitada a correos antiguos
    conocidos. El valor del proyecto Supabase `Harrysboutique` se actualizó y
    verificó como `contacto@harrysboutique.cl` sin sobrescribir valores
    personalizados.
- Validaciones ejecutadas:
  - `npm run type-check`.
  - `npm run test`: 29 archivos y 308 pruebas.
  - Las 9 pruebas enfocadas de contenido, SEO y Favoritos también pasan.
  - `npm run build`.
  - Revisión responsive mediante Chrome DevTools Protocol a 375, 768, 1280 y
    1440 px, sin desbordamiento horizontal en FAQ, Envíos, Devoluciones y
    carrito.
  - El lint global conserva advertencias de formato preexistentes en 101
    archivos ajenos a esta fase; los archivos intervenidos se formatearon con
    Prettier.
- Resultado: ambos canales quedan diferenciados en descubrimiento, confianza y
  postventa. El stock de Mercado Libre no se inventa ni se deriva del stock
  local.
- Pendientes: OAuth y sincronización de precio, stock, órdenes o devoluciones de
  Mercado Libre permanecen fuera de esta fase.
- Riesgos: las condiciones legales y comerciales deberán revisarse cuando se
  incorporen nuevos tipos de productos personalizados o cambie la normativa.

## 2026-07-13 - Featured Products Admin Control

- Rama usada: `codex/home-content-admin`.
- Objetivo: alinear la selección visible del Admin con los cuatro productos que
  aparecían por fallback en el Home.
- Archivos modificados:
  - `harrys-boutique-next/src/app/(admin)/admin/home/page.tsx`
  - `harrys-boutique-next/src/components/admin/home-content-manager.tsx`
  - `harrys-boutique-next/src/app/api/admin/home-content/route.ts`
- Cambios realizados:
  - Si aún no existe configuración persistida, Admin preselecciona cuatro
    productos activos y disponibles.
  - Se añadieron miniaturas y estado de disponibilidad al selector.
  - Cliente y servidor impiden guardar menos de cuatro productos visibles.
  - El guardado posterior convierte la selección en la fuente explícita del
    Home.
- Validaciones: `npm run type-check`, `npm run build`, `npm run test` y
  `git diff --check` correctos.

## 2026-07-13 - Featured Products Ordering UI

- Rama usada: `codex/home-content-admin`.
- Objetivo: simplificar el Admin y hacer explícito el control de orden de los
  productos destacados.
- Archivo principal modificado:
  - `harrys-boutique-next/src/components/admin/home-content-manager.tsx`
- Cambios realizados:
  - Se ocultó del panel la sección de bloques por categoría, que no aportaba a
    la operación actual.
  - Productos destacados separados de productos disponibles.
  - Cada seleccionado muestra miniatura, posición, botones subir/bajar y quitar.
  - Se puede introducir directamente la posición 1, 2, 3, etc.
  - Se conserva el mínimo obligatorio de cuatro productos.
- Validaciones: `npm run type-check`, `npm run build`, `npm run test` y
  `git diff --check` correctos.

## 2026-07-13 - Collections Ordering and Featured Grid

- Rama usada: `codex/home-content-admin`.
- Objetivo: permitir reordenar colecciones y mejorar la densidad del selector
  de productos destacados.
- Archivo modificado:
  - `harrys-boutique-next/src/components/admin/home-content-manager.tsx`
- Cambios realizados:
  - Colecciones ahora muestran posición y controles subir/bajar, además del
    campo numérico existente.
  - Productos seleccionados se muestran en dos columnas desde tablet/desktop.
  - Mobile conserva una sola columna para facilitar la operación táctil.
- Validaciones: `npm run type-check`, `npm run build`, `npm run test` y
  `git diff --check` correctos.

- Se añadió la acción protegida `categories` para guardar el orden completo de
  las colecciones en una sola operación transaccional.

## 2026-07-13 - Editorial About and Contact Pages

- Rama usada: `codex/home-content-admin`.
- Objetivo: alinear Nosotros y Contacto con el lenguaje editorial del Home.
- Archivos modificados:
  - `harrys-boutique-next/src/components/store/about-page-client.tsx`
  - `harrys-boutique-next/src/app/(store)/contact/page.tsx`
- Cambios realizados:
  - Nosotros pasó de una secuencia predominantemente textual a una composición
    editorial con hero visual, imágenes reales, historia breve, valores,
    timeline y cierre fotográfico.
  - Contacto ahora tiene hero visual, formulario destacado, canales de atención,
    ubicación y enlaces de ayuda con los primitives compartidos.
  - Se reutilizaron imágenes existentes del proyecto sin agregar dependencias ni
    cambiar el flujo de contacto.
- Validaciones: `npm run type-check`, `npm run build`, `npm run test` y
  `git diff --check` correctos.

## 2026-09-02 - Auditoria responsiva Home + Tienda

- Rama usada: feature/storefront-style-regularization.
- Objetivo: confirmar que Home y Tienda se ven correctamente en las
  resoluciones criticas (375, 640, 1024, 1920) tras la regularizacion visual
  y el fix del hero full-bleed, sin introducir cambios de layout nuevos.
- Metodo: capturas via CDP (Emulation.setDeviceMetricsOverride) + scroll
  nativo del navegador embebido en cada breakpoint para Home y Tienda.
- Resultado:
  - 375px: hero apilado, tarjetas de confianza legibles, boton "Filtros"
    full-width, toolbar de busqueda/orden apilado, grid de 2 columnas sin
    overflow.
  - 640px: categorias en 2 columnas, sidebar de filtros visible (breakpoint
    sm), grid de 3 columnas.
  - 1024px: nav desktop, hero con imagen lateral, categorias en 3 columnas,
    sidebar + grid de 4 columnas, footer sin solapamientos.
  - 1920px: layout centrado por max-w-[1536px], sin distorsion.
  - No se detectaron bugs de layout nuevos; no se requirieron cambios de
    codigo adicionales.
- Validaciones ejecutadas sobre archivos modificados en la fase de
  regularizacion visual (navbar, footer, cart-drawer, product-card,
  product-grid, collection-filters, tienda/page, home-editorial-\*, paginas
  de ayuda/pago/perfil, etc.):
  - pm run type-check: OK.
  - pm run lint: OK para todos los archivos tocados (se corrio
    prettier --write solo sobre esos archivos; persisten warnings de
    Prettier preexistentes en ~95 archivos no tocados en esta rama, como
    src/lib/_.ts y src/components/admin/_, fuera de alcance de esta
    fase).
  - pm run test: 309/309 tests pasando (29 archivos).
- Pendientes: correr prettier --write sobre el resto del repo (admin y
  lib) en una fase de limpieza aparte, ya que no esta relacionado con la
  regularizacion visual del storefront.

## 2026-10-13 - Skills de diseno para Claude Code + ajustes storefront

- Rama usada: feature/storefront-style-regularization.
- Objetivo: incorporar skills de diseno curadas para Claude Code a nivel de
  proyecto y cerrar los ajustes pendientes del storefront (contacto, ficha de
  producto, fondo de producto).
- Archivos modificados:
  - `harrys-boutique-next/.claude/skills/` (nuevo, 21 skills).
  - `harrys-boutique-next/skills-lock.json`, `.prettierignore`.
  - `src/app/(store)/contact/page.tsx`, `src/app/(store)/product/layout.tsx`
    (nuevo), `src/app/globals.css`, `src/components/store/product-info.tsx`,
    `src/components/store/store-editorial-header.tsx`.
- Cambios realizados:
  - Skills instaladas con `npx skills add ... -a claude-code --copy`:
    jakubkrehel/skills (better-\*, interface-review, state-machine, break),
    emilkowalski/skills (mobile-native, animate, animation-performance,
    review/improve-animations, find-animation-opportunities, emil-design-eng),
    MengTo/Skills (no-ai-design-slop, audit-ai-design-slop) y Supabase
    reinstalada para Claude (antes solo existia en `.agents/` para Codex).
  - Se revisaron 7 repos (~330 skills); se descartaron Owl-Listener,
    garden-skills, tastemaker, landing-page-design y el resto de MengTo por
    bajo encaje, solapamiento o conflicto con AGENTS.md.
  - `.claude/` agregado a `.prettierignore` (contenido de terceros).
  - Contacto: se elimina el hero con imagen; el formulario pasa a ser el h1.
  - Ficha de producto: Fit Lab / Atelier como paneles editoriales con eyebrow
    y flecha; nuevo token `--color-canvas` y layout de producto con fondo
    canvas full-bleed.
  - Filas de categoria de Tienda navegan con `scroll={false}`.
- Validaciones: `npm run type-check` OK, `npm run test` 309/309, `npm run
build` OK, Prettier OK en archivos tocados. Lint global conserva 94
  warnings preexistentes (CRLF por `core.autocrlf`, ya registrados).
- Pendientes: aplicar las skills sobre el storefront por fases (auditoria
  mobile-native, estados de carrito/checkout, revision de motion).
- Riesgos: las skills de terceros corren con permisos completos del agente;
  revisar diffs al actualizarlas con `npx skills update`.

## 2026-10-18 - Consolidación de ramas y auditoría del ecommerce

- Rama usada: `chore/repo-consolidation-audit` (solo documentación).
- Objetivo: dejar un único `main`, inventariar skills/MCP y auditar lo que
  existe y falta en la tienda.
- Cambios en Git:
  - `main` avanzó por fast-forward a `94e03ea` (contenido de
    `feature/storefront-style-regularization`), validado con `type-check`,
    `test` 309/309 y `build` OK antes de publicar.
  - Se borraron local y remotamente las 9 ramas `codex/*` ya mergeadas y las
    dos ramas `feature/*`.
  - `feature/conversion-redesign` (julio 2026, un commit "ok", 20 archivos en
    conflicto con `main`, diseño ya superado) no se mergeó; quedó respaldada
    en la tag `archive/conversion-redesign-2026-07` en origin.
- Archivos: `ECOMMERCE_IMPROVEMENT_PLAN.md` (nuevo), `WORK_LOG.md`.
- Resultado: la auditoría y el plan por fases viven en
  `ECOMMERCE_IMPROVEMENT_PLAN.md`.
- Pendientes: ejecutar las fases 1 a 7 del plan; decidir checkout invitado.
- Riesgos detectados: `npm run check` y `npm run ci` nunca ejecutan tests
  porque `lint` corta la cadena; faltan `.env.example` y
  `.env.production.example` citados por README y checklist.

## 2026-10-18 - Formato global y finales de línea

- Rama usada: `chore/format-and-eol`.
- Objetivo: dejar `npm run lint` (Prettier) en verde para que `npm run check`
  y `npm run ci` vuelvan a ejecutar los tests, y evitar que Windows vuelva a
  introducir CRLF.
- Archivos modificados:
  - `.gitattributes` (nuevo): `* text=auto eol=lf`, `.bat/.cmd` en CRLF y
    binarios declarados.
  - `harrys-boutique-next/scripts/seed-snapshot.json`: único archivo con
    cambios reales de formato Prettier.
- Cambios realizados:
  - Diagnóstico: el índice ya estaba en LF; los 94 avisos de Prettier venían
    de archivos con CRLF en el working copy por `core.autocrlf=true`.
  - Se normalizaron 398 archivos del working copy a LF (sin cambios de
    contenido para Git) y se ejecutó `prettier --write .` desde la app.
  - Clones existentes en Windows deben ejecutar `git add --renormalize .` o
    volver a hacer checkout tras este commit para que Prettier pase en local.
- Validaciones: `npm run check` (type-check + lint + test 309/309) OK,
  `npm run build` OK.
- Resultado: `npm run lint` pasa en todo el repositorio; `check` y `ci` vuelven
  a cubrir los tests.
- Pendientes: ninguno en esta fase.
- Riesgos: ninguno detectado; el snapshot de seed sigue parseando como JSON.

## 2026-10-18 - Archivos .env de ejemplo y README

- Rama usada: `docs/env-examples`.
- Objetivo: recrear `.env.example` y `.env.production.example`, citados por
  README, checklist y `.gitignore` pero ausentes del repo, y corregir el README.
- Archivos modificados:
  - `harrys-boutique-next/.env.example` (nuevo).
  - `harrys-boutique-next/.env.production.example` (nuevo).
  - `README.md`.
- Cambios realizados:
  - Los ejemplos listan todas las variables leídas por `src/`, `scripts/`,
    `next.config.ts`, Sentry y Docker, con valores placeholder y comentarios.
  - README: se elimina `legacy/` (ya no existe), el setup local indica que
    `npm run dev` exige Supabase (no Docker local) y se retira la prioridad
    abierta sobre `legacy/`.
- Validaciones: Prettier sobre README; los `.env*.example` no se formatean.
- Resultado: setup local documentado y reproducible.
- Pendientes: `src/lib/env.ts` valida variables pero ningún módulo lo importa;
  conectarlo al arranque en una fase posterior.
- Riesgos detectados: las versiones anteriores de ambos archivos (borradas en
  `147c1d3`, 2026-07-13) contenían valores opacos que parecen credenciales
  reales y siguen en el historial de Git. Rotar NEXTAUTH_SECRET, Vercel Blob,
  MercadoPago, Resend, Upstash, Supabase y la contraseña de Postgres, y evaluar
  purgar el historial si el repositorio es público.

## 2026-10-18 - Tests del webhook y create-preference de MercadoPago

- Rama usada: `test/mercadopago-routes`.
- Objetivo: cubrir con tests las dos rutas con más lógica de dinero, que no
  tenían ninguna prueba.
- Archivos nuevos:
  - `harrys-boutique-next/src/app/api/mercadopago/__tests__/webhook.test.ts`
    (17 casos).
  - `harrys-boutique-next/src/app/api/mercadopago/__tests__/create-preference.test.ts`
    (16 casos).
- Cambios realizados:
  - Webhook: firma HMAC inválida o secreto ausente, notificaciones no de pago,
    orden inexistente, aprobación (PROCESSING, carrito borrado, email),
    reserva de cupón, idempotencia, monto y moneda distintos, pagos
    pendientes, rechazo y reembolso con liberación de stock y cupón, doble
    liberación, pago aprobado tras liberar stock, fallo de email y fallo de
    MercadoPago (500 para reintento).
  - create-preference: 401, origen no confiable, rate limit, body inválido,
    MercadoPago no configurado, 404 por orden ajena, orden pagada, reserva
    liberada o expirada, método distinto, preferencia creada con monto del
    servidor y URLs correctas, email del comprador, limpieza fallida y error
    del SDK.
  - Los tests corren en entorno `node` (`// @vitest-environment node`) con
    Prisma, MercadoPago, auth y rate limiter mockeados; `order-lifecycle` se
    ejecuta real contra el `tx` mockeado.
- Validaciones: `npm run check` OK (type-check, Prettier, 342 tests en 31
  archivos).
- Resultado: el flujo de pago queda protegido ante regresiones.
- Pendientes: ninguno en esta fase.
- Riesgos: ninguno; no se tocó código de producción.

## 2026-10-18 - Mercado Libre: OAuth y sincronización de publicaciones

- Rama usada: `feature/mercadolibre-oauth-sync` (sin mergear: requiere
  migración en producción antes del deploy).
- Objetivo: dejar de tratar Mercado Libre como un enlace ciego; sincronizar
  precio, estado y disponibilidad de cada publicación vinculada.
- Archivos principales:
  - `prisma/schema.prisma` y migración `20261018120000_add_mercado_libre_sync`
    (campos `mercadoLibreAvailable`, `mercadoLibreSyncedAt`,
    `mercadoLibreSyncError` en `products`; tabla
    `mercado_libre_connections`).
  - `src/lib/mercado-libre-auth.ts` (OAuth con PKCE, intercambio y refresh de
    tokens, cifrado AES-256-GCM, persistencia) y
    `src/lib/mercado-libre-sync.ts` (multiget de 20 ítems, mapeo de estados,
    resumen y estado de integración).
  - Rutas admin `api/admin/mercadolibre/{connect,callback,connection,sync}` y
    cron `api/cron/mercadolibre-sync`; `vercel.json` con cron diario.
  - `src/lib/mercado-libre.ts`: disponibilidad derivada
    (`available/sold_out/paused/closed/unknown`) y mapeo de estados de ítems.
  - Tienda: `product-card`, `product-info`, `structured-data`, `catalog`,
    `collection-data`, `home-content`, `best-seller`, `related-products`,
    página de producto.
  - Admin: `mercado-libre-connection-panel.tsx` y página de configuración.
  - `.env.example`, `.env.production.example`, README, PRODUCTION_CHECKLIST,
    ECOMMERCE_IMPROVEMENT_PLAN.
- Cambios realizados:
  - El precio local de un producto vinculado se reemplaza por el de Mercado
    Libre en cada sync; el stock local nunca se deriva de
    `available_quantity`, solo se guarda si hay unidades.
  - Publicaciones pausadas, finalizadas o agotadas muestran su estado y dejan
    de enlazar; las no sincronizadas conservan el comportamiento anterior.
  - JSON-LD expone `availability` para productos de Mercado Libre solo cuando
    existe sincronización.
  - Tokens cifrados con `MERCADOLIBRE_TOKEN_SECRET` o `NEXTAUTH_SECRET`; rotar
    `NEXTAUTH_SECRET` sin definir el primero obliga a reconectar.
- Validaciones: `npm run type-check`, Prettier, `npm run test` (36 archivos,
  ~400 tests, 65 nuevos de Mercado Libre) y `npm run build`.
- Pendientes (manuales):
  1. Crear la app en developers.mercadolibre.cl con `offline_access` y
     redirect URI `https://<dominio>/api/admin/mercadolibre/callback`.
  2. Definir `MERCADOLIBRE_CLIENT_ID`, `MERCADOLIBRE_CLIENT_SECRET`,
     `CRON_SECRET` (y opcional `MERCADOLIBRE_TOKEN_SECRET`) en Vercel.
  3. Aplicar `npm run db:migrate:deploy` contra producción y recién entonces
     mergear la rama a `main`.
  4. Conectar la cuenta desde `/admin/settings` y ejecutar "Sincronizar ahora".
- Riesgos: desplegar la rama sin la migración rompe las consultas de productos
  (columnas nuevas). El plan Hobby de Vercel limita el cron a una vez al día;
  el botón manual cubre cambios urgentes. No se probó contra la API real por
  falta de credenciales; la cobertura es con `fetch` mockeado.

## 2026-10-18 - ISR en Home y páginas de ayuda con revalidación desde el admin

- Rama usada: `feature/home-isr-revalidate`.
- Objetivo: dejar de renderizar Home, Nosotros, FAQ, Envíos y Devoluciones en
  cada visita (`force-dynamic`) sin perder la frescura del contenido editado
  en el admin.
- Archivos modificados:
  - `src/app/(store)/{page,about/page,faq/page,envios/page,devoluciones/page}.tsx`:
    `export const revalidate = 300`.
  - `src/lib/cache.ts`: `revalidateHomePage()` y
    `revalidateStoreContentPages()`.
  - Rutas admin que ahora revalidan: `api/admin/home-content` (Home),
    `api/testimonials` y `api/testimonials/[id]` (Home), las cinco rutas de
    `api/instagram/posts` (Home) y `api/settings` (Home, Nosotros, FAQ,
    Envíos, Devoluciones, Contacto y Tienda).
- Cambios realizados: las páginas públicas sin datos de sesión se sirven
  desde la caché de ruta con revalidación cada 5 minutos y bajo demanda al
  guardar contenido; productos, categorías y hero ya revalidaban `/`.
- Verificación previa: según `prerender-manifest.json`, `/product/[id]` se
  renderiza de forma dinámica (no había caché obsoleta de productos) y
  `/tienda` también es dinámica por `searchParams`.
- Validaciones: `npx next typegen`, `npm run check` y `npm run build`.
- Pendientes: carrito y checkout siguen dinámicos por diseño (dependen de la
  sesión).
- Riesgos: el build de producción ahora necesita acceso a la base de datos
  para prerenderizar la Home y las páginas de ayuda, igual que `/tienda`.

## 2026-10-18 - Checkout: validación de dirección alineada y pulido de UX

- Rama usada: `fix/checkout-address-validation`.
- Objetivo: eliminar un bug que rechazaba compras válidas y modernizar el
  checkout con las skills de diseño instaladas (`mobile-native`,
  `no-ai-design-slop`, `better-accessibility`, `better-writing`).
- Bug corregido: el formulario mostraba "Apellido" y "Código postal" como
  opcionales, pero `POST /api/orders` y `POST /api/user/addresses` los exigían.
  Cualquier compra sin esos datos fallaba con "Error al crear el pedido".
- Archivos principales:
  - `src/lib/validations/checkout-address.ts` (nuevo): esquema único con
    mensajes en español para formulario y API.
  - `src/app/api/orders/route.ts`, `src/app/api/user/addresses/route.ts`.
  - `src/components/store/address-form.tsx`, `checkout-page-client.tsx`,
    `src/app/(store)/checkout/page.tsx`.
  - Eliminados `checkout-progress.tsx` y `trust-badges.tsx`.
- Cambios realizados:
  - Etiquetas asociadas a sus campos, `autocomplete` del navegador,
    `inputmode` en teléfono y código postal, errores en línea con
    `aria-invalid`/`aria-describedby` y foco al primer campo inválido.
  - Regiones y comunas con tildes; las direcciones guardadas sin tilde se
    siguen reconociendo.
  - Se quitó el indicador "Paso 1 de 3" (nunca avanzaba) y el bloque de cuatro
    insignias genéricas; en su lugar, garantías concretas junto al botón de
    pago (MercadoPago, envío gratis desde el umbral vigente, 10 días de
    retracto) y aviso "Agrega $X más y el envío es gratis".
  - Resumen con miniaturas, talla y unidades; métodos de pago y direcciones
    guardadas como `radiogroup` accesible.
  - Textos en español de Chile ("Pagas", "aceptas", "intenta"), mayúsculas
    de oración y título "Finalizar compra".
  - Se eliminaron los logos Visa/Mastercard que apuntaban a archivos
    inexistentes (dos 404 en cada visita).
- Validaciones: `npm run check` (360 tests), `npm run build`; 18 tests nuevos
  de validación y del formulario.
- Pendientes: verificar en un teléfono real el autocompletado y el teclado.
- Riesgos: ninguno detectado; los cambios de API solo relajan campos que el
  formulario ya presentaba como opcionales.

## 2026-10-18 - Modernización móvil del storefront

- Rama usada: `feature/storefront-modernization`.
- Objetivo: aplicar la skill `mobile-native` y corregir defectos visibles en
  capturas a 390 px y 1440 px (Playwright).
- Archivos principales: `src/app/layout.tsx`, `src/app/globals.css`,
  `home-editorial-hero.tsx`, `product-card.tsx`, `product-info.tsx`, layouts
  y páginas que usaban `100vh`.
- Cambios realizados:
  - `viewport` con `theme-color` del header, `color-scheme: light` e
    `interactive-widget=resizes-content`; sin `user-scalable=no`.
  - Las 14 reglas `:hover` propias quedan bajo
    `@media (hover: hover) and (pointer: fine)`: en móvil ya no se "pegan"
    tras un toque (por ejemplo, el botón dorado que se elevaba).
  - Campos a 16 px en pantallas táctiles para que iOS no haga zoom al
    enfocar; `touch-action: manipulation` y `user-select: none` en controles;
    `text-size-adjust` fijo.
  - `svh` en lugar de `vh`/`dvh` en el hero y los contenedores de página.
  - Hero móvil: los botones ya no parten el texto ("Ver / prendas") y tienen
    ancho uniforme; las garantías apilan icono y texto en dos columnas.
  - Tarjetas: el CTA de Mercado Libre cabe en una línea ("Mercado Libre ↗",
    con "Comprar en" para lectores de pantalla).
  - Ficha: "Selecciona una talla", tallas con `aria-pressed`, controles de
    cantidad de 44 px con "−" real y cantidad anunciada.
- Validaciones: `npm run check` y `npm run build`; capturas antes/después.
- Pendientes: confirmar en un teléfono real (hover, zoom de inputs, teclado).
- Riesgos: `viewport-fit=cover` no se activó a propósito; la tienda no pinta
  UI de borde a borde y así evita contenido bajo el notch en horizontal.

## 2026-10-18 - Checkout como invitado

- Rama usada: `feature/guest-checkout` (sin mergear: requiere migración en
  producción antes del deploy).
- Objetivo: permitir comprar sin crear cuenta, decisión aprobada por el dueño
  el 2026-10-18.
- Archivos principales:
  - `prisma/schema.prisma` y migración `20261018140000_guest_checkout`
    (`orders.userId` y `coupon_redemptions.userId` opcionales, columnas
    `customerEmail`/`customerName` con backfill desde `users`; la FK de
    pedidos sigue en `RESTRICT`).
  - `src/lib/guest-orders.ts` (token HMAC por pedido, cookie firmada).
  - `src/app/api/orders/route.ts`, `api/mercadopago/create-preference`,
    `api/mercadopago/webhook`, `api/orders/[id]` y `resend-email`.
  - `src/app/(store)/orders/[id]/page.tsx` (nuevo), `checkout/page.tsx`,
    `checkout-page-client.tsx`, `login-page-client.tsx`, `src/proxy.ts`,
    vistas admin de pedidos y búsqueda.
- Cambios realizados:
  - El invitado paga con MercadoPago; el pago contra entrega sigue exigiendo
    cuenta y ahora respeta el ajuste `cash_on_delivery_enabled` en el
    servidor.
  - Al crear el pedido se guarda una cookie httpOnly firmada; el retorno de
    MercadoPago va a `/orders/[id]`, que valida cookie o el token del enlace
    enviado por email ("Ver mi pedido").
  - Emails de confirmación y estado usan el snapshot del cliente cuando no
    hay usuario; el admin muestra "Invitado" y busca por nombre o email.
  - Login en flujo de compra ofrece "Continuar como invitado".
- Validaciones: `npm run check` (376 tests, 16 nuevos para invitados),
  `npm run build`; checkout revisado en capturas a 390 y 1440 px con las
  peticiones de escritura bloqueadas.
- Pendientes (manuales): aplicar la migración con `npm run db:migrate:deploy`
  en producción y recién entonces mergear la rama. Opcional: definir
  `GUEST_ORDER_SECRET` para no depender de `NEXTAUTH_SECRET`.
- Riesgos: desplegar sin la migración rompe todas las consultas de pedidos.
  Rotar `NEXTAUTH_SECRET` sin `GUEST_ORDER_SECRET` invalida los enlaces de
  seguimiento ya enviados a invitados.

### Nota 2026-10-18 (tras integrar `main` con ISR)

- Desde que la Home se prerenderiza en el build, `npm run build` de esta rama
  falla con `P2022` (`products.mercadoLibreAvailable` no existe) mientras la
  migración `20261018120000_add_mercado_libre_sync` no esté aplicada en la
  base a la que apunta el build. En Vercel el deploy fallaría y la versión
  anterior seguiría activa. Aplicar la migración primero y luego mergear.
- `npm run check` (type-check, Prettier y 413 tests) pasa en esta rama.

## 2026-10-18 - Rama de release con las dos migraciones pendientes

- Rama usada: `release/ml-sync-guest-checkout` (reemplaza a
  `feature/mercadolibre-oauth-sync` y `feature/guest-checkout`, que se
  eliminaron para dejar una sola rama pendiente).
- Motivo: ambas features necesitan migraciones y chocaban entre sí en
  `schema.prisma`, los `.env` de ejemplo, el checklist y este log; se
  resolvieron aquí una sola vez.
- Verificación: el diff de `main` contra el schema combinado coincide con
  las migraciones `20261018120000_add_mercado_libre_sync` y
  `20261018140000_guest_checkout`; `npm run check` pasa (429 tests). `npm run
build` compila y solo falla al prerenderizar la Home por `P2022` mientras
  falten las columnas nuevas en la base.
- Despliegue: aplicar `npm run db:migrate:deploy` con la `DIRECT_URL` de
  producción, mergear esta rama a `main` y configurar las variables de
  Mercado Libre cuando estén. Sin credenciales de Mercado Libre la
  sincronización queda inactiva y el checkout como invitado funciona igual.

## 2026-12-15 - Recibir pedidos sin Mercado Pago ni Blue Express

- Rama usada: `feature/order-readiness` (sale de
  `feature/security-perf-blueexpress-prep`).
- Cambios realizados:
  - Nuevo medio de pago `transfer`. Se activa en `/admin/settings` > Pagos con
    `bank_transfer_enabled` y `bank_transfer_details`; apagado por defecto. Los
    datos se muestran en `/orders/[id]` y en el email mientras el pago está
    pendiente, y `GET /api/settings` (público) no los expone.
  - Mercado Pago solo se ofrece con `MERCADOPAGO_ACCESS_TOKEN` y
    `MERCADOPAGO_WEBHOOK_SECRET` definidos. Antes, sin token, se creaba el
    pedido y se reservaba stock antes de fallar.
  - Los pedidos por transferencia y contra entrega ahora envían email al
    cliente. Todo pedido confirmado avisa a `CONTACT_EMAIL`.
  - El email de confirmación muestra la dirección legible en vez de JSON.
  - Peso y medidas del paquete en crear/editar producto.
- Validaciones: `npm run check` (444 tests), `npm run build`, las 22
  migraciones y el seed sobre un Postgres 16 vacío, y compra de invitado por
  transferencia en navegador hasta marcarla pagada en el admin.
- Despliegue: el dueño restauró el proyecto de Supabase; se respaldó la base y
  se aplicaron las 3 migraciones pendientes antes de publicar en `main`.
- Pendientes (manuales): cargar los datos bancarios en el admin y confirmar
  `CONTACT_EMAIL` y Resend en Vercel.
- Riesgos: las transferencias reservan stock sin vencimiento; si no pagan, hay
  que cancelar el pedido en el admin para liberarlo.
