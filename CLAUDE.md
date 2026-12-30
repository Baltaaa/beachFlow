# Prius Playa Grande — Landing Page (beachFlow)

## Qué es este proyecto

Landing page del beach club **Prius Playa Grande** (Playa Grande, Mar del Plata).
Deploy en producción: https://priusplayagrande.pages.dev/

⚠️ **Migración de dominio en curso:** el desarrollo sigue por ahora en la URL de Worker
(`priusplayagrande.pages.dev`), pero los DNS ya están transferidos y el dominio oficial
de producción va a ser **`priusplayagrande.com.ar`**, ya linkeado al worker. Cuando se
confirme el corte definitivo, actualizar cualquier referencia hardcodeada a la URL vieja
(meta tags OG, sitemap, canonical links, config de Supabase/n8n si aplica, variables de
entorno con la URL del sitio) para que apunten al dominio `.com.ar`.

Este repo (`beachFlow`) es la landing. Existe un segundo proyecto, la **CRM web app**,
que es un repo/codebase separado pero comparte el mismo proyecto de Supabase. Cambios
de schema en Supabase deben considerar ambos consumidores y sus distintos contextos de auth
(landing: acceso anónimo para inserts; CRM: acceso autenticado para reads/updates).

## Stack

- **Vite + React + JSX** — NO es Next.js. No usar convenciones de Next (ni App Router,
  ni `process.env.NEXT_PUBLIC_*`, ni `next/image`, etc.)
- **Tailwind CSS v3.4** (`postcss.config.js` + `tailwind.config.js`; el `postcss.config.mjs` de v4 que quedó suelto no se usa)
- Deploy: **Cloudflare Pages**
- Backend/automatización: **Supabase** + **n8n** (`priuspg.app.n8n.cloud`) + **CallMeBot** (WhatsApp)

## ⚠️ Regla crítica: variables de entorno

Este proyecto usa **exclusivamente** `import.meta.env.VITE_*`.

NUNCA usar `process.env.NEXT_PUBLIC_*` — es un error que se repitió antes con Gemini/Dyad.
Cualquier código, ejemplo o snippet que toque env vars debe usar la sintaxis de Vite.

## Sistema de diseño (rebranding Bolt, 12/2026)

⚠️ **Reemplaza al sistema anterior** (Exo + Instrument Sans, dorado `#F2CA50`,
negro/carbón `rgb(23,23,23)`). No "corregir" el sitio de vuelta a eso: el
cambio fue pedido y aprobado (rama `rebranding-bolt`). Lo único que
conserva `#F2CA50` es `src/components/plano/` (copia exacta de priusApp, no
se edita acá) y `marco/LeyendaPlano.jsx`, que acompaña al plano.

### Dónde vive
- **Tokens:** `tailwind.config.js` (`theme.extend.colors`) y las mismas
  variables en `:root` de `src/index.css`. Nada de hex sueltos en componentes
  de la landing.
- **Clases de componente** (`@layer components` en `src/index.css`):
  `.btn-primary`, `.btn-ghost`, `.btn-outline`, `.btn-link` /
  `.btn-link-dark`, `.nav-link`, `.kicker` / `.kicker-light`, `.h1-hero`,
  `.h2-section`, `.card`, `.card-hover`, `.icon-tile-soft`, `.chip` /
  `.chip-gold`, `.hero-overlay`, `.avatar-neutral`. Se aplican sobre los
  `<button>`/`<a>` existentes sin tocar `onClick`, `href` ni `type`.
- **4K:** las clases de componente van en `@layer components`, así que las
  utilidades responsive (`2xl:`, `3xl:`) que se ponen al lado las pisan. Al
  usar una clase de componente, **conservar siempre** las utilidades de tamaño
  de 2xl/3xl que tenía el elemento (ej.
  `h2-section text-2xl md:text-4xl 3xl:text-6xl`).

### Tipografía
- **Títulos / display:** Space Grotesk 500/600/700 (`font-display`).
- **Cuerpo / UI:** DM Sans 400/500/600/700 (`font-sans`). No hay 300: no usar
  `font-light`.
- Se cargan desde Google Fonts en `index.html` (`display=swap`).
- **H1 landing** (`.h1-hero`): 600, `clamp(44px, 7vw, 84px)`, line-height
  0.98, letter-spacing `-0.04em`, MAYÚSCULAS. El tramo destacado va en `<em>`
  (gold-text).
- **H2 de sección** (`.h2-section`): 600, `clamp(28px, 3.6vw, 42px)`,
  line-height 1.1, letter-spacing `-0.03em`, MAYÚSCULAS.
- **Kicker** (`.kicker` sobre oscuro, `.kicker-light` sobre claro): 11px, 800,
  tracking `0.2em`, con una línea de 20×1px antes.
- **Piso de legibilidad en la landing:** nada visible por debajo de 11px.

### Paleta (tokens)
| Grupo | Tokens |
|---|---|
| Base oscura | `ink-950` #0B1116 (hero, footer, secciones oscuras), `ink-900` #101A22 (header, menú mobile), `ink-850` #1D2A34, `ink-700` #34414A, `hero-account` #101011 |
| Textos | `text-strong` #172029, `text-heading` #18242D, `text-body` #40505A, `text-muted` #79838A, `text-faint` #8C969A, `text-on-dark` #C8D0D5, `text-on-dark-muted` #9FB0BA |
| Superficies | `surface` #FFFFFF, `canvas` #F6F6F4 (fondo de la página), `chip` #EBECE9, `line` #E7E9E5, `line-soft` #EDF0ED |
| Dorado | `gold` = `gold-500` #F7C943 (botón primario), `gold-400` #FFD75D (hover), `gold-text` #F4C83F (texto sobre oscuro), `gold-ink` #94741C (links sobre claro), **`gold-on-light` #A87C14** (palabras doradas de títulos sobre claro), `gold-soft` #FFF5D7, `gold-soft-ink` #886A14, `gold-nav` #F9CB45, `star` #F0B429 |
| Teal (solo Mi cuenta) | `teal-900` #153D4A, `teal-200` #B1C3C6, `teal-soft` #DCEEF1, `teal-icon` #286A7C |

Reglas de contraste (medidas con WCAG, solo landing):
- Texto dorado **sobre canvas o blanco**: siempre `gold-on-light`
  (3,49:1). `gold-text`/`gold-500` dan 1,45:1 y quedan solo para fondos
  oscuros y fotos.
- `.kicker-light` es `#646E74` (4,82:1 sobre canvas).
- El teal no se usa en la landing: un solo acento, el dorado.
- Alias que siguen existiendo para no romper código viejo: `hairline` = `line`,
  `prius.background` = `canvas`, `prius.black` (#000).

### Botones, cards y radios
- Botones siempre píldora (`9999px`), MAYÚSCULAS, tracking `0.09em`.
- Cards: radio 20px, borde `line`, sombra `0 16px 35px #18242D0A`. Hover
  `translateY(-4px)`.
- Escala de radios: 20px cards grandes, 16px filas, 12px tiles, 10px íconos.
- Avatares con iniciales: degradé neutro `#6F7C83 → #25333D`. Nada de
  `bg-blue-*`.

### Responsive
- Obligatorio desde **360px** (mobile) hasta **4K / 2560px+**
- Usar `max-w` containers para que el contenido no se estire feo en pantallas grandes

### Secciones reales del sitio (orden actual)

`hero` → `partners` (Socios Estratégicos) → `servicios` → `mercado-playa` → `testimonios` → `contacto`

⚠️ **Eventos salió del sitio (12/2026, lo reemplazó Mercado Playa):** no hay
sección, ancla `#eventos`, pestaña de Servicios ("Gastronomía", con Mercado
Playa y La Boyita en lugar del salón) ni opción "Eventos" en el cotizador.
`no-regresion.spec.js` verifica que no aparezca "evento" en `/` ni en
`/mi-prius`. No volver a agregarlo.

Headings de servicios confirmados en producción (útil para no duplicar/inventar nombres):
Deck Principal, Reposeras Ergonómicas, Solárium & Pileta, Sabores de Costa, Lanzamientos y
Cenas, Barra de Encuentros, Conexión estable para reuniones (coworking), Espacio de
Sombrillas, Espejo de Agua, Aqua Dance, Celebraciones Privadas, Casamientos y Fiestas de 15,
Cocktails de Autor, Baños Renovados, entre otros.

## Zonas del código: funcional vs visual

**Separar siempre cambios visuales de cambios funcionales.** No tocar lógica funcional
al hacer cambios de UI, salvo pedido explícito:

- Lógica del **cotizador** (pasos, estados) — actualmente funcionalmente congelada,
  no se debe tocar hasta que avance el desarrollo del CRM
- Integraciones con **Supabase**
- **Webhook de n8n**
- Estados de **modales**
- Lógica de **filtros**

## Lead capture (en producción, funcionando)

- `ContactSection.jsx` — formulario de 5 campos con validación de estados
- Pipeline: form (`fetch` a `VITE_N8N_WEBHOOK_URL`) → n8n (`prius-leads` workflow) → Supabase tabla `leads`
- ⚠️ **Corrección (auditoría 08/10/2026):** `ContactSection.jsx` **no inserta en Supabase
  directamente** — hace `fetch POST` al webhook de n8n, y es n8n el que escribe en `leads`
  (presumiblemente con service role, no con la anon key). Verificado con la anon key: el
  rol `anon` NO tiene permiso de `select` ni de `insert` sobre `leads` (`permission denied
  for table leads`). La descripción vieja de "RLS: insert anónimo" ya no aplica tal cual —
  cualquier futuro insert directo desde este repo con la anon key necesita que priusApp
  habilite esa policy primero.
- **Pendiente:** nodo de notificación WhatsApp vía CallMeBot en el workflow de n8n
  (bloqueado hasta tener acceso físico al WhatsApp del balneario para registrarlo)

## Prius Club (roadmap, no iniciado)

Sistema de fidelización dentro de la SPA existente (NO ruta/página separada):
- 3 tiers: Arena, Marea, Horizonte
- Generación de QR
- Links de referido únicos (captura de parámetro `?ref=`)
- Tabla Supabase `referrals`
- La barra de anuncios debe scrollear a `#prius-club`

Schema de Supabase y prompt de UI todavía no arrancados.

## ⚠️ Regla permanente: toda imagen nueva se optimiza SIEMPRE

Cada vez que se agreguen imágenes nuevas al proyecto (sin excepción, sea cual sea la
sección), Claude Code debe por defecto:

1. Convertirlas a **WebP** con `cwebp -q 85`
2. Nombrarlas en **kebab-case** descriptivo
3. Nunca dejar el archivo original (JPG/PNG) pesado en `public/images/` — solo el
   `.webp` optimizado
4. Confirmar tamaño final antes de commitear (`du -h`) para verificar que no se
   esté repitiendo el problema de imágenes de 10-20MB+ que tuvo el proyecto

Esto aplica automáticamente sin que haga falta pedirlo en cada prompt puntual.

## Assets e imágenes

- Optimización con `cwebp`, baseline de calidad **q=85** (q=80 disponible si se necesita
  más reducción de tamaño a costa de calidad)
- ⚠️ **Hay una limpieza de imágenes pesadas pendiente en `/public/images`** — varios
  archivos de 10-20MB+ sin optimizar. Antes de agregar imágenes nuevas, revisar que
  no se repita el problema.
- Assets ya establecidos: `prius-logo-white.png` (fondo transparente, texto blanco,
  para navbar), logo original, favicons completos (múltiples tamaños + Apple touch icon)

## Navbar sticky (header único de toda la web, 12/2026)

Adaptativo, con `prius-logo-white.png` siempre visible: transparente arriba de
todo, `ink-900` sobre secciones oscuras y claro (blanco, bordes `line`, textos
`text-strong`, íconos `gold-ink`) sobre secciones claras. El color sale del
`data-theme` de lo que tiene detrás.

**Es el mismo componente en toda la web:** landing, Mi Prius (`ShellCuenta`),
`/r/:codigo`, la carta de cada local y `/reservar`. No hay otra topbar.
- `solido`: sin el estado transparente (páginas sin hero oscuro: la carta y
  `/reservar`).
- `ocultarEnCompacto`: `/reservar` en mobile y en pantallas ≤ 620px de alto,
  donde manda el stepper compacto (la página no scrollea).
- Fuera de la landing, las secciones van a `/#seccion` y el logo a `/`.
- Pinta `<meta name="theme-color">` con el color del header en cada estado.
- `ShellCuenta` deja 84px (`.shell-lugar-navbar`) cuando no hay hero, el alto
  de la topbar vieja, así los pasos sin scroll de `/reservar` no cambiaron.

## Bug conocido pendiente

Marquee de "Socios Estratégicos" (logos de partners) duplica logos incorrectamente
dentro del viewport por mal manejo del array en el loop infinito.

## Flujo de trabajo

- Cambios visuales y funcionales van en commits/prompts separados
- Cuando se pida un cambio de UI, no asumir que también hay que tocar lógica —
  si hace falta, preguntar antes
- Priorizar código explícito y scopeado; evitar refactors amplios no pedidos

## Reservas públicas y DB compartida con priusApp

### Propiedad del schema
- beachFlow comparte el proyecto Supabase `oslbsnwccchdxmbjhhcg` con el CRM (repo priusApp).
- Schema, migraciones, RLS y Edge Functions son propiedad exclusiva de priusApp. Desde este repo nunca se migra ni se despliegan funciones.
- El MCP de Supabase de este repo es read_only.
- Fuente de verdad de reglas de negocio y datos: el CLAUDE.md de priusApp.

### Qué puede hacer la anon key (contrato)
- Ejecutar `disponibilidad_publica(desde, hasta)` y `cotizar(tipo_unidad, tipo_alquiler, metodo, desde, hasta)`.
- ⚠️ **`buscar_unidad_vecina` ya no está disponible para la web** (12/2026): arranca con `fn_exigir_personal()` y `anon` no tiene EXECUTE; solo la usa el personal del CRM (un cliente con sesión también recibe 401). La vecina se calcula en el cliente con `src/features/reservas/vecina.js`, que replica exactamente su SQL sobre lo que ya devolvió `disponibilidad_publica` (mismo tipo, libre, distinta de la elegida; orden: misma fila primero, menor `|orden − orden_base|` con null como 0, `fila` y `orden` ascendentes con null al final; `contigua` = misma fila y `|Δorden| = 1`). Buscar la vecina no hace ninguna llamada de red.
- Leer `config_reservas_publicas`.
- Insertar en `leads` (form de contacto, comportamiento heredado).
- Nada más: nunca lee `reservas`, `clientes` ni `pagos`.
- Toda creación de reserva pasa por una Edge Function de priusApp (`crear-reserva-publica`, fase 2), nunca por insert directo.
- El cliente nunca envía precios: los calcula el servidor.

### Plano de la landing
- Es EL MISMO plano diario del CRM: misma grilla, construida con `unidades.fila` y `unidades.orden`, donde los pasillos son saltos en `orden`.
- Se filtra por las fechas elegidas en el paso 1 del form.
- No muestra ningún dato de clientes. Toda unidad con `bloqueada = true` (ocupada por día, período o temporada, preconfirmada vigente o no habilitada web) aparece con un candado. Las libres son seleccionables.
- Tiempo real: suscripción al canal Broadcast `disponibilidad`, evento `cambio`. Al recibirlo, se vuelve a llamar `disponibilidad_publica` para las fechas actuales con un debounce de unos 500 ms. El payload no trae datos; es solo un aviso.
- El componente visual del plano se porta desde priusApp, en la fase 4, como componente puramente presentacional (recibe unidades y devuelve la grilla). Los dos repos usan Tailwind v3, así que las clases se copian tal cual.

### Form step-by-step (/reservar)
Plan original de 7 pasos; lo implementado hoy son 3 (Fechas, Lugar,
Confirmar) más Listo: ver "Reserva online en `/reservar`".

Reglas del form:
- Capacidad: carpa 6, sombrilla 4 (dato de `unidades.capacidad`). Si las personas superan la capacidad, se marca una segunda unidad vecina (`vecina.js`, la regla de `buscar_unidad_vecina` calculada en el cliente) que el cliente puede cambiar por otra libre. Máximo `config.max_unidades_por_reserva`; si se necesitan más, se ofrece contacto con administración.
- Si `config.activo = false`, el form muestra que las reservas online no están disponibles y ofrece contacto.
- Sin tarifa (cotizar devuelve null), esas fechas no se pueden reservar online.

### Confirmación y QR (/r/:codigo)
- Código `PRIUS-XXXXXX`.
- El QR (librería `qrcode`) contiene la URL `https://priusplayagrande.com.ar/r/PRIUS-XXXXXX`, sin datos sensibles.
- La página /r/:codigo obtiene los datos mínimos con la Edge Function `consultar-reserva` (fase 2) y muestra el QR descargable y un botón para compartir por WhatsApp (wa.me).
- En recepción se escanea el QR o se dicta el código. Con eso solo falta cobrar.

### Orden de trabajo
- beachFlow 1-B (este repo): preparación, contrato y smoke test.
- priusApp 2: Edge Functions.
- priusApp 3: Recepción.
- beachFlow 4: form y plano, con diseño previo en Stitch.
- beachFlow 5: página del QR y email.

### Hallazgos de la auditoría 1-B (08/10/2026) — importante para fases 2, 4 y 5
- **`config_reservas_publicas.activo = false` en este momento.** El form de reservas, cuando se construya, debe arrancar mostrando el mensaje de "reservas online no disponibles" hasta que se active desde priusApp.
- `tipos_alquiler_web` actual: `["dia", "periodo"]` (sin `"temporada"` todavía).
- `max_unidades_por_reserva = 2`, `max_reservas_activas_por_telefono = 2`, `dias_anticipacion_max = 60`, `hora_corte_noshow = 12:00:00`.
- `cotizar(...)` devuelve `null` hoy (no hay tarifas cargadas en `tarifas`, 0 filas) — comportamiento esperado, sin error.
- **Firmas exactas confirmadas por MCP (introspección read-only, `pg_proc`):**
  - `disponibilidad_publica(p_desde date, p_hasta date) RETURNS TABLE(unidad_id uuid, numero integer, tipo text, fila integer, orden integer, capacidad integer, bloqueada boolean)`
  - `cotizar(p_tipo_unidad text, p_tipo_alquiler text, p_metodo text, p_desde date, p_hasta date) RETURNS numeric`
  - `buscar_unidad_vecina(p_unidad uuid, p_desde date, p_hasta date) RETURNS TABLE(unidad_id uuid, contigua boolean)` — el parámetro se llama **`p_unidad`**, no `p_unidad_id`. Importante: **no devuelve los datos completos de la unidad**, solo `unidad_id` y `contigua` — el form tiene que cruzar ese id con el resultado ya cargado de `disponibilidad_publica` para mostrarla en el plano.
- El rol `anon` **no tiene ningún permiso sobre `leads`** (ni `select` ni `insert` — `permission denied for table leads`, con RLS habilitado en la tabla), lo que confirma que el insert real pasa por n8n con otra credencial, no por la anon key del browser. Antes de que el form de reservas (fase 4/5) necesite insertar algo directamente con la anon key, hay que confirmar con priusApp qué tabla/RPC es la vía correcta — no asumir que `leads` acepta insert anónimo.
- **Columnas reales de `leads`** (confirmadas por MCP): `id, created_at, nombre, telefono, email, asunto, mensaje, origen, estado, notas_crm, motivo, datos_form`. `estado` ∈ `nuevo|contactado|convertido|descartado` (default `nuevo`). `motivo` ∈ `contacto|form_abandonado|grupo_grande|temporada|sin_disponibilidad` (default `contacto`). `datos_form` es `jsonb`, nullable.
- No existe la herramienta `generate_typescript_types` en el MCP de este repo (scope `features=database,docs`, sin el grupo `development`). `src/lib/reservas-contrato.ts` quedó escrito a mano a partir del schema real en vez de derivarse de un `src/types/supabase.ts` generado — si se necesita ese archivo, hay que ampliar el scope del MCP desde priusApp/Supabase o generarlo con la CLI de Supabase (no instalada en este entorno).

## Reserva online en `/reservar` (12/2026, rama `reservar-v2`)

⚠️ **Reemplaza al overlay de 6 pasos** (Fases 4B a 6B, más abajo: lo que
dicen de `ReservaFlow`, `PanelReserva`, `BarraPaso` y `pasos/Paso2..6` es
histórico; esos archivos ya no existen). **Ninguna regla de negocio cambió:**
cambiaron el recorrido y la piel.

### Una sola página (12/2026, `pagina/LayoutReservar.jsx`)
`LayoutReservar` es lo único que dibuja la estructura de **todos** los pasos
(Fechas, Lugar, Confirmar, el simulador, Listo y "pausadas"): la foto del
balneario de fondo con sus sombras (desde 768px), el navbar **siempre
oscuro** (`Navbar forzarOscuro`), la fila de título (textos en
`TITULOS_RESERVAR` de `mensajes.js`), el stepper y **una sola card blanca**
(`.rv-hoja`, `min(1120px, 100% − 48px)`, con el alto que queda). Los pasos
van adentro con `<Outlet />`: el shell no se desmonta al cambiar de paso
(`data-shell-id` estable; `e2e/reservar-una-pagina.spec.js`); solo el
contenido de la card hace un fundido de 200 ms (sin animación con
`prefers-reduced-motion`). **La fila de título es la misma en todos los pasos,
Fechas incluido** (eyebrow y título a la izquierda, stepper a la derecha,
centrados entre sí; ≥ 1024 en una línea, de 768 a 1023 apilados): el stepper,
el título y el top de la card no se mueven al cambiar de paso
(`e2e/reservar-fila-titulo.spec.js` lo mide a 1288×693, 1440×900 y
1920×1080, ±1px). Mobile y pantallas ≤ 620px de alto: sin
fila de título ni navbar, el stepper compacto y la card (en Confirmar, el
simulador y Listo la card es transparente: sus secciones ya son cards; Lugar
casi de borde a borde). `verificarSinScroll` también verifica el shell (foto,
navbar oscuro y ancho de la card) en toda la matriz.

### Rutas y pasos
Cualquier "Reservá" lleva a **`/reservar`** (con `VITE_RESERVAS_ONLINE=off`,
al cotizador), una página con el shell de Mi
cuenta (`ShellCuenta`, todo dentro de `.prius-account`; estilos en
`src/styles/reservar.css`). Cada paso es una ruta, así el "atrás" del
navegador vuelve un paso:
1. **`/reservar` — Fechas** (`pagina/PasoFechas.jsx`): Día / Período (solo los
   de `config.tipos_alquiler_web`; con uno solo no hay segmented), calendario
   (día con flechas ‹ ›; período con dos clics y mínimo 2 días), personas y
   carpa o sombrilla. Cada card muestra la capacidad de `unidades.capacidad`
   (vía `disponibilidad_publica`) y el precio en efectivo de `cotizar`; sin
   tarifa dice "Sin tarifa online" y queda deshabilitada; si el grupo necesita
   más que `max_unidades_por_reserva`, lo avisa y ofrece la consulta. La foto
   del hero es el fondo de la página (≥ 768px) y arriba va la fila de título
   de todos los pasos ("Reservá online · Paso 1 de 3" / "Elegí tus fechas").
   Ver "Sin scroll".
2. **`/reservar/lugar` — Lugar** (`pagina/PasoLugar.jsx` +
   `pagina/usePlanoLugar.jsx`): el plano de priusApp sin excepciones
   (`MarcoPlanoClaro` + `PlanoClaro` + `CeldaClara`) a todo el alto debajo de
   la topbar y el stepper. En mobile (<768) se oculta la topbar y queda el
   stepper compacto ("← · 2 de 3 · Elegí tu lugar") con el marco compacto a
   pantalla completa. Los chips arrancan en "Todo" (con el tipo del Paso 1 prendido, el aro de
   `resaltada` tapaba la diferencia de la vecina sugerida); fechas y personas
   se cambian desde el header; sin `onCerrar`. Pie: resumen, precio estimado,
   "Elegí por mí" y "Continuar". En mobile el resumen va en dos líneas (las
   unidades y "$ X · efectivo"; fechas y personas ya están en las pills).
3. **`/reservar/confirmar` — Confirmar** (`pagina/PasoConfirmar.jsx` +
   `pagina/TusDatos.jsx`): grilla de Mi cuenta (resumen a la izquierda con
   "Cambiar"; a la derecha Tus datos, Cómo pagás, el checkbox obligatorio y
   "Confirmar reserva"). Tus datos tiene los 4 estados de vínculo de la Fase 5B.
4. **`/reservar/listo`**: `TarjetaQR` con el QR y el código reales, el badge
   (una reserva web sin pago nace preconfirmada; cuando `mi_cuenta()` la trae
   se usa la suya), "Ver en mi cuenta" y "Volver al inicio". Refresca la cuenta.

**Guardas** (`src/pages/Reservar.jsx`): sin fechas válidas o sin tipo, Lugar y
Confirmar vuelven a `/reservar`; sin unidad, Confirmar vuelve a Lugar; Listo
sin una reserva recién creada va a `/mi-cuenta/reservas`. Volver desde Listo
arranca de cero. Reservas pausadas o env vars faltantes: "Reservas online
pausadas" con WhatsApp y "Dejar mi consulta".

**Entradas:** RESERVÁ del navbar (desktop y mobile), "Reservá" de la topbar de
Mi cuenta (no se muestra dentro de `/reservar`), "Reservar" / "Reservar
ahora" de Mi cuenta y "Carpas & Sombrillas" del cotizador (navega; las otras 3
opciones no cambiaron). **Salidas a consulta** (temporada, grupo grande, sin
disponibilidad, pausadas, límites): `navigate('/#contacto', { state:
{ consultaReserva: { asunto, mensaje } } })`; `ContactSection` arranca en su
Paso 2 de datos con ese asunto y mensaje y manda lo de siempre a n8n.

### "Elegí por mí" (decisión de Balta: el orden del plano)
`src/features/reservas/elegirPorMi.js` (con tests): la primera unidad libre del
tipo elegido en el orden de `disponibilidad_publica` (`fila` y `orden`
ascendentes, nulls al final). Si hacen falta dos, la segunda es la vecina de
`vecina.js`. Sin par: el aviso de siempre y la consulta. Sin ninguna libre:
"No quedan lugares libres para esas fechas" y la consulta. La marca en el
plano (elegida y sugerida), acerca el mapa si la casilla se ve chica y se puede
cambiar tocando otra.

### Persistencia v2 y login
- `sessionStorage`, clave **`prius_reserva_v2`**
  (`persistenciaFlow.js`): mismos campos que la v1 más `tipo`, con
  `paso: 'fechas' | 'lugar' | 'confirmar'`; TTL 1 h; nunca el `resultado`. Se
  guarda en cada cambio (también sobrevive a un refresh de la pestaña).
- Al leer, una **v1** (`prius_reserva_v1`, del overlay) se migra (2 → fechas,
  3 → lugar, 4 y 5 → confirmar) y se borra.
- `redirectTo` = `window.location.origin + '/reservar/confirmar?reserva=continuar'`.
  **Compatibilidad:** `/?reserva=continuar` con un flow guardado redirige a
  `/reservar/confirmar` (`LandingPage.jsx`, después de que supabase-js lea la
  sesión de la URL; el error de OAuth viaja en el state de la navegación).
- Al entrar a Confirmar se revisa que lo elegido siga libre; si no, vuelve a
  Lugar con "Alguien reservó esa unidad recién."

### Ocupación en vivo y el respaldo de 60 s
`useDisponibilidad` no cambió: RPC, Broadcast `disponibilidad`/`cambio` con
debounce de 500 ms, al volver el foco y cada 60 s, más ↻. **El respaldo de
60 s no se saca:** el Broadcast sale de triggers en `reservas` y `unidades`, y
una preconfirmada que **vence por `vence_at`** no dispara ningún evento; lo
único que la libera en la web es ese refresco periódico.

### Errores al confirmar (los mismos mapeos de `api.js`)
`login_requerido` → vuelve a Tus datos con "Tu sesión venció…" sin perder
nada; `unidad_no_disponible` → Lugar con el aviso; `sin_tarifa` → Fechas;
`reservas_desactivadas` → pausadas; `limite_por_telefono` /
`limite_por_cuenta` → su texto y "Consultar"; el resto, su texto y WhatsApp.

### Simulador de pago con Mercado Pago (`VITE_PAGO_ONLINE_MODO`)
Maqueta funcional del pago 100% online, **solo** con
`VITE_PAGO_ONLINE_MODO=simulado` (en Cloudflare Pages, solo Preview). Sin la
variable vale `off` y el flujo queda exactamente igual.
- **No cobra, no llama a Mercado Pago, no crea ninguna reserva** (nada de
  `crear-reserva-publica`, Turnstile ni Edge Functions desde que se elige la
  opción). El preview usa la misma base que el CRM: una reserva "pagada" sin
  pago real bloquearía lugares y sería un dato falso en Caja. El lead
  `form_abandonado` de "Tus datos" sigue saliendo como siempre, al entrar a
  Confirmar con sesión.
- En Confirmar: "Pagar online con Mercado Pago" con el chip "SIMULACIÓN" y
  el monto de `cotizar` con el método `mercado_pago` (si no hubiera, el de
  transferencia). El checkbox se cambia por el aviso de simulación y el botón
  dice "Pagar $ X".
- **`/reservar/pago`** (`pagina/PasoPago.jsx`): resumen, medio y resultado a
  simular (los códigos de las tarjetas de prueba: APRO, CONT, OTHE, FUND,
  SECU y CALL; sin ningún campo de tarjeta). Después, procesando 2 s y el
  resultado: Listo simulado (`TarjetaQR` con `simulacion`, sin QR ni código),
  pendiente o rechazado con "Probar con otro medio". La franja "Modo
  simulación" va en todas las pantallas. Cada etapa es una ruta; recargado,
  vuelve a Confirmar.
- **Código:** `src/features/pagos/` (`proveedorPagos.js`, la interfaz;
  `simulador.js`; `mercadoPago.js`, el esqueleto). El estado del pago vive en
  memoria, nunca en `prius_reserva_v2`.
- **Pago real:** plan en `docs/pagos-mercadopago.md` (es trabajo de priusApp
  más el front).
- **Tests:** `e2e/pago-simulado.spec.js` corre solo en los proyectos
  `simulado-*`, contra un segundo dev server con la variable (puerto
  `E2E_PORT + 1`).

### Sin scroll: todo entra en la pantalla (12/2026)
**Ningún paso de `/reservar` scrollea la página**, ni vertical ni horizontal,
en ningún tamaño: Fechas, Lugar, Confirmar, el simulador y Listo.
`ShellCuenta pantalla` mide `100dvh` (topbar incluida, sin footer) y cada paso
se arma con el alto que queda (`src/styles/reservar.css`, sección "Pantalla sin
scroll"). No se resuelve con texto por debajo de 11px: dentro de `/reservar`
hay un piso de 11px también para las clases de Mi cuenta (que fuera de acá
mantienen los tamaños de Bolt).
- **Fechas:**
  - Desde 768px (y > 620px de alto): las dos columnas son **un bloque
    centrado** (vertical y horizontal) en la card, que conserva el alto del
    shell. Izquierda: "¿Cuándo venís?" + Día/Período, el calendario (la
    columna mide lo que sus 7 días) y el resumen pegado debajo. Derecha,
    separada por una línea `#EDF0ED`: personas, las dos cards de tipo
    (estiradas para que el botón quede alineado con el resumen), el link de
    temporada y "Ver lugares libres". El día crece con el espacio de la card
    (`--rv-dia-f`, container query sobre el contenido de la card: 32 a 56px);
    `--rv-fijo` es lo que no son días. En pantallas grandes los días quedan en
    56px y sobra margen arriba y abajo (parejo).
  - Tests: `e2e/reservar-fila-titulo.spec.js` (1288×693 … 2560×1440): ningún
    hueco vertical > 48px entre elementos, márgenes arriba/abajo ±8px, sin
    scroll.
  - Mobile: una columna, sin topbar, con el stepper compacto ("← · 1 de 3 ·
    Fechas"), las cards de tipo lado a lado y el botón abajo a todo el ancho.
  - El calendario siempre tiene 6 semanas (`fixedWeeks`). El tamaño de cada día
    sale del alto disponible (container queries): 32–56px desde 768, 34–44px en
    mobile y 32–48px en pantallas bajas.
- **Pantallas bajas (≤ 620px de alto):** sin topbar y con el stepper compacto.
  Con ≤ 520px y ancho de tablet (apaisado), el resumen de fechas sube a la fila
  de Día / Período y Confirmar usa la franja de resumen.
- **Confirmar:**
  - Desde 1000px: Tus datos a la izquierda; Cómo pagás (métodos en dos columnas
    de filas de 56px) y el aviso a la derecha.
  - De 768 a 999px y en mobile: el resumen es una franja de una línea arriba.
  - En todos los tamaños el botón queda fijo abajo.
- **Simulador y Listo:** cada pantalla entera; los botones, fuera del área que
  podría scrollear.
- **Piso honesto:** si algo no entra, scrollea **por dentro** de su card y el
  botón principal sigue a la vista. Pasa con:
  - Confirmar en celulares de 640–667px de alto (360×640, 375×667).
  - Confirmar con el formulario de alta abierto en mobile.
  - Confirmar en 844×390.
  - Algunas pantallas del simulador en 360×640, 375×667 y 844×390.
  - Todo, por debajo de 360px de alto.
- **Lugar:** con poca altura el plano entra entero y las casillas quedan chicas:
  se acerca con zoom, como en el CRM.
- **Tests:**
  - `e2e/reservar-sin-scroll.spec.js` y `e2e/pago-simulado-sin-scroll.spec.js`
    recorren la matriz (1280×600 … 2560×1440, 768×1024, 1024×768, 360×640 …
    412×915, 844×390 y el piso 568×320 / 844×340).
  - En cada paso verifican: sin scroll de página, el botón principal entero y
    tocable, y ningún texto < 11px.
  - Se excluye el interior del plano, que es copia del CRM y se agranda con zoom.

### Emojis de unidad: los del CRM (`src/lib/unidadIcono.js`)
Copia exacta de priusApp (con su test `unidadIcono.test.ts`): carpa = 🏠,
sombrilla = 🏖️, cabina y locker sin emoji. **Toda pantalla o texto que nombre
una unidad lo toma de ahí** (`unidadConEmoji(tipo, numero)` → "🏠 Carpa 19";
para listas, `unidadesConEmoji` de `datosCuenta.js`): las cards de Fechas, los
chips del plano (`emojiCarpa` / `emojiSombrilla` de `MarcoPlanoClaro`), el pie,
Confirmar, Listo, el simulador, Mi cuenta, el chip del navbar y `/r/:codigo`.
**Prohibido usar `Tent` / `Umbrella` de lucide para unidades** (regla de lint
`no-restricted-imports` en /reservar, Mi cuenta, /r/ y pagos). No se tocan el
rótulo "⛱️ Sector Sombrillas" de `PlanoGrid` (es del plano del CRM) ni el
ícono de "Carpas & Sombrillas" del cotizador (es un servicio, no una unidad).

### Tests y `check:plano`
`e2e/reservar.spec.js` (Fechas, guardas, atrás, entradas, login, migración,
Listo), `e2e/marco-reserva.spec.js` (el plano en la página, Broadcast simulado
con `simularRealtime`, vecina, "Elegí por mí"), `e2e/cuenta-google.spec.js`
(Tus datos y errores) y `reserva-flow*.spec.js`. **`pnpm check:crm`** (alias
`check:plano`) compara con `../../prius-app` lo que es copia exacta:
`src/components/plano/` y `src/lib/unidadIcono.js` (+ su test), y falla si hay
diferencias (si priusApp no está al lado, avisa y sale sin error).

## Fase 4B — Reserva online sin pago (implementado, rama `fase4b-reservas`)

### Flujo implementado
En el Paso 1 del cotizador existente (`ContactSection.jsx`), la opción
**"Carpas & Sombrillas"** lleva a `/reservar` (desde 12/2026; antes abría el
flujo de 6 pasos) en vez de ir directo al Paso 2 de datos de siempre. Las otras opciones (Cabinas & Lockers y Otra
consulta; "Eventos" se sacó en 12/2026) siguen exactamente igual, con el mismo `fetch` al webhook de n8n
de siempre — nada de su código se tocó.

### Regla de branding
Manda el sistema visual del sitio (desde 12/2026, el de Bolt: Space
Grotesk + DM Sans y los tokens dorados de "Sistema de diseño"; los pasos del
flujo toman esos tokens). De Stitch
(`design/stitch/reservas/`) solo se tomó la estructura/disposición de las
pantallas nuevas — sus colores, fuentes y radios no se usaron donde no
coincidían con producción. Única excepción: el flujo de reserva entero vive en
el marco de la "vista clientes" del CRM (`MarcoPlanoClaro`, claro, con
Manrope), copia exacta de priusApp, no de Stitch (Fase 6B; antes el plano era
Glass Dark). Los estilos nuevos quedan
acotados a los componentes del cotizador y a `/r/:codigo`
(`src/features/reservas/*.css`, nunca CSS global). No-regresión verificada
con capturas Playwright de la landing completa fuera del cotizador
(`e2e/no-regresion.spec.js`, baseline en
`e2e/no-regresion.spec.js-snapshots/`).

### Mensaje obligatorio: sujeta a disponibilidad hasta el pago
Todos los textos viven centralizados en `src/features/reservas/mensajes.js`
(incluida la hora de `config.hora_corte_noshow`). Paso 5 tiene un checkbox
obligatorio — sin tildarlo, el botón de confirmar queda deshabilitado.
**Prohibido usar "garantizada", "asegurada" o "confirmada" para una
reserva que todavía no se pagó** — en ningún texto nuevo de este flujo.

### Contenido inventado por Stitch que NO se implementó
Temporizador de "cupo reservado 15 minutos", "Bonificación 7%"/"Tarifa
lista"/"Sin recargo"/comprobante por WhatsApp/botón de pago instantáneo,
"lista de espera", "Sector central"/"Ubicación privilegiada"/"Sector
premium"/"Espacio seguro & lockers incluidos"/"Conexión cifrada SSL",
"Comprobante oficial válido" (en `/r/` dice "Tu reserva"), años fijos tipo
"Temporada 2025", filas/sectores inventados del plano de Stitch (se usa
siempre el componente real), y links de navegación que no existen en la
landing.

### Estructura de `src/features/reservas/`
`api.js` (RPCs + Edge Functions con mapeo de errores de negocio),
`mensajes.js`, `fechas.js`, `useConfigReservas.js`, `useDisponibilidad.js`
(RPC + Broadcast `disponibilidad`/`cambio`, debounce 500ms),
`useTurnstile.jsx`, `vecina.js`, `elegirPorMi.js`, `persistenciaFlow.js`,
`reglasFechas.js`, `marco/` (selectores de fechas y personas, leyenda, pie
del marco) y `pagina/` (los pasos de `/reservar` y su estado,
`useFlowReservar.js`). La página es `src/pages/Reservar.jsx`.

### Plano
`src/components/plano/` sigue siendo copia exacta de priusApp — no se edita
acá (ver `PORTABILIDAD.md`). Hoy es la de **priusApp `6e8aaaf`** (Fase 6A.2,
rama `fase6a-plano-clientes`). Zoom, pan y gestos son de esa carpeta
(`usePlanoEncuadre`, `ZoomPanPinch`); "el primer toque acerca" vive afuera,
en `pagina/usePlanoLugar.jsx`, a propósito. Ver "Fase 6B" abajo.

### Turnstile
Un solo widget invisible/managed montado por `/reservar` (`useTurnstile`),
reseteado después de cada uso porque el token es de un solo uso.
`obtenerToken()` espera a que el widget esté renderizado (`onWidgetLoad`,
hasta 15 s) antes de `execute()`, encola las llamadas (lead y reserva pueden
pisarse) y nunca queda colgada: sin token devuelve `null` (30 s de tope) y la
Edge Function responde `captcha_invalido`. Antes, `execute()` sobre un widget
sin cargar solo logueaba "Turnstile has not been loaded or container not
found" y la promesa no resolvía nunca. Hoy usa
`VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA` (clave de prueba pública
de Cloudflare) — **reemplazar por la clave real antes de activar
reservas online**.

### A prueba de fallas si faltan env vars (oct 2026)
`src/lib/supabase.js` **nunca** llama a `createClient()` sin las dos env
vars de Supabase — antes lo hacía siempre, y `createClient()` tira una
excepción sincrónica si falta la URL; como ese módulo se importa desde
`ContactSection.jsx` (que siempre se renderiza en la landing), una sola env
var faltante dejaba **toda la landing en blanco**, no solo el cotizador.
Ahora exporta `supabaseConfigurado` (boolean) y `supabase` (cliente real, o
`null` si falta algo). Lo mismo con `VITE_TURNSTILE_SITE_KEY`
(`turnstileConfigurado` en `useTurnstile.jsx`). `Reservar.jsx` chequea
ambos flags antes de renderizar cualquier paso: si falta cualquiera de los
dos, muestra directamente el estado "Reservas Online Pausadas" — el resto
de la landing sigue funcionando normal. Verificado a mano simulando cada
variable faltante por separado (sin tocar el código, solo el `.env` local).

### Variables de entorno obligatorias en Cloudflare Pages (Production y Preview)
Las cuatro se necesitan en **ambos** entornos (Production y Preview) del
proyecto de Cloudflare Pages — la landing usa el mismo proyecto Supabase en
los dos:

| Variable | Requerida | Nota |
|---|---|---|
| `VITE_SUPABASE_URL` | Sí | `https://oslbsnwccchdxmbjhhcg.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Sí | anon key del mismo proyecto |
| `VITE_N8N_WEBHOOK_URL` | Sí (para que el form de contacto mande de verdad) | sin ella, `ContactSection.jsx` solo simula éxito en consola, no llega nada a n8n |
| `VITE_TURNSTILE_SITE_KEY` | Sí | hoy la clave de prueba `1x00000000000000000000AA`; reemplazar por la real antes de activar reservas |
| `VITE_PAGO_ONLINE_MODO` | No (se resuelve sola) | `off` \| `simulado`. Ver la tabla de abajo. |
| `VITE_RESERVAS_ONLINE` | No (se resuelve sola) | `on` \| `off`. Interruptor de las reservas online **del lado de la web**. Ver la tabla de abajo. |

#### Interruptores resueltos en el build (12/2026, `src/lib/resolverFlags.js`)
`vite.config.js` resuelve `VITE_RESERVAS_ONLINE` y `VITE_PAGO_ONLINE_MODO`
con `CF_PAGES_BRANCH` (la define Cloudflare Pages en cada build). **Una
variable cargada a mano en Cloudflare gana siempre.**

| Entorno | `CF_PAGES_BRANCH` | `VITE_RESERVAS_ONLINE` | `VITE_PAGO_ONLINE_MODO` |
|---|---|---|---|
| Producción | `main` | `off` | `off` |
| Preview (cualquier otra rama de Cloudflare, p. ej. `fase4b-reservas`) | la rama | `on` | `simulado` |
| Local y CI | — | `on` | `off` |

- Con `VITE_RESERVAS_ONLINE=off`, `VITE_PAGO_ONLINE_MODO` queda en `off`
  aunque se cargue (no hay qué pagar).
- **`off` = la web reserva como antes de `/reservar`:** todos los "Reservá" y
  "Reservar" (navbar, Mi Prius) van al cotizador (`/#contacto`); "Carpas &
  Sombrillas" del cotizador manda el lead a n8n como las otras opciones (como
  `main` antes de esta fase); `/reservar*` muestra "pausadas" en su shell, con
  `<meta name="robots" content="noindex">`. Mi Prius sigue andando entero.
- **No es `config_reservas_publicas.activo`**: la base la comparte el preview
  (hoy en `true`). Para reservar online tienen que estar prendidas las dos.
- Para prender las reservas en producción: `VITE_RESERVAS_ONLINE=on` en
  Production (y antes, Mercado Pago real, la clave real de Turnstile y el
  dominio en `ALLOWED_ORIGINS`).
- Tests: `resolverFlags.test.js` y el proyecto e2e `produccion` (build con
  `CF_PAGES_BRANCH=main` + `vite preview`, `e2e/produccion.spec.js`).

#### Cómo volver atrás un deploy de producción
- **Inmediato:** Cloudflare Pages → `priusplayagrande` → Deployments →
  "Rollback" al deploy anterior de producción.
- **En el repo:** `git revert -m 1 <hash del merge>` en `main` y push (nunca
  `--force`).

Si falta `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` o
`VITE_TURNSTILE_SITE_KEY`, el flujo de reserva cae solo a "pausadas" (ver
arriba) — no rompe el resto del sitio. Si falta `VITE_N8N_WEBHOOK_URL`, el
form de contacto (las opciones del Paso 1, incluido el flujo de consulta
de reservas) deja de enviar nada de verdad sin avisar visualmente al
usuario — confirmar que esté siempre cargada en los dos entornos.

### Flujo de consulta (temporada, grupo grande, sin disponibilidad, pausadas, límite por teléfono)
Reutiliza el Paso 2 de datos ya existente de `ContactSection.jsx` y el
mismo envío a n8n de siempre — mismo payload, sin campos nuevos. El
contexto (fechas, personas, motivo) va dentro del texto de `mensaje`.

### EMAIL_RESERVA_ACTIVO
`false` en `mensajes.js` — la línea "también te lo enviamos a tu email" en
el Paso 6 y en `/r/:codigo` queda oculta hasta la Fase 5 (entrega de QR por
email).

### Verificación obligatoria
Playwright, `channel: 'chrome'`, proyectos `mobile-360`, `mobile-390` y
`desktop-1440` (`playwright.config.js`, `pnpm run test:e2e`). Ningún paso
de este flujo se da por terminado sin pasar por ahí.

⚠️ **El puerto 5173 es también el default del dev server de priusApp.** Si el
CRM está levantado, `reuseExistingServer` hacía que toda la suite corriera
contra esa app y pasara o fallara por motivos inventados. El puerto ahora sale
de `E2E_PORT` (default 5173): con el CRM abierto, correr
`E2E_PORT=5180 pnpm run test:e2e`.

## Fase 5B — Login con Google en el form de reservas (implementado, rama `fase4b-reservas`)

### Qué cambia y qué no
Los pasos 1 a 3 (servicio, fechas y personas, plano) siguen **anónimos**: no
se pide login para mirar disponibilidad ni para elegir lugar. El login con
Google es obligatorio recién en el **Paso 4**, antes de confirmar y pagar.
El Paso 6 y `/r/:codigo` no cambiaron (consultar una reserva por código sigue
sin login); el resumen del Paso 5 ahora muestra el nombre del cliente
reconocido. El flujo de n8n y las otras tres opciones del cotizador no se
tocaron.

El contrato es de priusApp (Fase 5A): `mi_cuenta()`, `completar_cuenta(p)` y
`crear-reserva-publica` exigiendo sesión. Este repo nunca migra base, RLS ni
Edge Functions.

### Cliente de Supabase y persistencia durante el redirect
- `src/lib/supabase.js` crea el cliente con `persistSession: true`,
  `detectSessionInUrl: true` y **`flowType: 'pkce'`**. Los dos primeros ya eran
  el default de auth-js; `pkce` **no** lo es (el default es `'implicit'`).
- Antes de mandar al cliente a Google se guarda el flow entero en
  **`sessionStorage`**, clave versionada (hoy **`prius_reserva_v2`**, ver
  "Reserva online en `/reservar`"; la `v1` se migra al leerla)
  (`src/features/reservas/persistenciaFlow.js`), todo con try/catch y con un
  TTL de 1 hora. Se guarda paso, fechas, personas, unidades elegida y
  sugerida, método, `leadId` y datos tipeados; **nunca** el `resultado` de una
  reserva ya creada.
- `redirectTo` es `window.location.origin + '/reservar/confirmar?reserva=continuar'`
  (antes `/?reserva=continuar`, que hoy redirige ahí) — anda
  igual en localhost, en la preview y en producción, sin hardcodear nada.
  `queryParams: { prompt: 'select_account' }`.
- Al volver con `?reserva=continuar`, `/reservar/confirmar` restaura el flow
  y limpia el parámetro de la URL con `replaceState`.
- La clave se borra al confirmar la reserva, al resetear el flow y al salir
  hacia el form de consulta.
- Si al restaurar la unidad guardada ya está ocupada, Confirmar vuelve a
  pedir `disponibilidad_publica`, la deselecciona y manda a Lugar con el
  mismo aviso que usa el Realtime.
- Si el login falla o el cliente cancela en Google, vuelve al mismo paso con
  "No pudimos iniciar sesión con Google. Probá de nuevo." y el form intacto.

### `useCuentaCliente` — única fuente de la cuenta del cliente web
`src/features/cuenta/useCuentaCliente.js` expone
`{ sesion, cargando, cuenta, refrescar, actualizarCuenta, cerrarSesion }`. Desde
la Fase 6B es un **store único de módulo** (`useSyncExternalStore`): el navbar,
el flujo de reserva y `/mi-cuenta` comparten una sola suscripción a auth y un
solo `mi_cuenta()` por usuario; lo que refresca uno lo ven todos. `cuenta` es el
resultado de `mi_cuenta()`, cacheado mientras dura la sesión (clave: el
`user_id`, así un `TOKEN_REFRESHED` no vuelve a pedirla) y refrescado al
iniciar sesión o al llamar a `refrescar()`. No tiene nada de reservas a
propósito: **se reutiliza tal cual en la futura sección de actividades, la
carta y los pedidos desde la carpa por QR de unidad.**

Detalles del contrato que importan:
- `mi_cuenta()` y `completar_cuenta(p)` están **revocadas para `anon`** (solo
  `authenticated`): llamarlas sin sesión no devuelve `login_requerido` sino un
  `42501` de Postgres. Nunca se llaman sin sesión.
- `mi_cuenta()` no es pura: en el primer llamado puede crear el vínculo por
  email. Por eso se llama una vez y se cachea.
- El parámetro de `completar_cuenta` se llama literalmente **`p`**.

### Estados de vínculo en el Paso 4
| `cuenta.vinculo` | Qué muestra |
|---|---|
| sin sesión | Botón "Continuar con Google" y los dos textos de uso de datos. **Ningún campo de datos a la vista.** |
| `confirmado` | Tarjeta "Hola, `<nombre>`" con nombre, apellido, teléfono formateado y email **en solo lectura**, la línea "Tu unidad esta temporada: Carpa 19" si hay `unidades_vigentes`, botón "Continuar" y link "¿Algún dato está mal? Escribinos" (WhatsApp). |
| `ninguno` | Form de nombre, apellido, teléfono y DNI (opcional), con nombre y apellido precargados del `nombre_google`. El email es el de Google, visible y no editable. Al continuar llama a `completar_cuenta()` y usa **su respuesta** como cuenta nueva (`actualizarCuenta`): no vuelve a pedir `mi_cuenta()`. `ok:false` muestra su texto; si la respuesta sigue en `ninguno` (el `conflicto` de priusApp: teléfono/DNI de un cliente que ya tiene otra cuenta, o de varios) muestra "No pudimos vincular tu cuenta…". Nunca vuelve al form en silencio. |
| `pendiente` | "Encontramos un registro con esos datos. Lo confirmamos en recepción cuando llegues; tu reserva queda igual a tu nombre." y continúa normal, sin mostrar ningún dato del cliente existente. |

**La web nunca edita los datos de un cliente existente** (regla D5 de
priusApp): en `confirmado` no hay un solo input habilitado. Con sesión,
siempre visible "Conectado como `<email>` · Cambiar cuenta" (cierra sesión y
vuelve a Google con `select_account`, manteniendo el flow guardado).

El lead `form_abandonado` ahora se dispara **al tener sesión**, no en el blur
del teléfono, con el email verificado de la cuenta y el token del usuario
(`lead-reserva` acepta token opcional y, si viene, pisa el email y marca
`datos_form.cuenta_google`). Mismas reglas de actualización por `lead_id`.

### Paso 5 y sesión vencida
`crear-reserva-publica` **exige sesión**. `supabase.functions.invoke` ya manda
el `Authorization: Bearer <access_token>` solo: `fetchWithAuth` usa
`getSession().access_token` y cae en la anon key si no hay sesión (verificado
en `@supabase/supabase-js` 2.99.3) — no hace falta `setAuth` manual.
- Si responde **401 `login_requerido`**, el flujo vuelve al Paso 4 con
  "Tu sesión venció, iniciá sesión de nuevo" **sin perder el resto del flow**.
- Error nuevo mapeado: **`limite_por_cuenta`** (el límite de reservas activas
  ahora se cuenta también por cuenta, no solo por teléfono), más
  `cuenta_personal` y `sin_email`.
- El **email ya no se manda** en el payload: lo toma el servidor del JWT.
  Nombre, apellido y teléfono **sí se siguen mandando** incluso para un
  cliente reconocido — el schema zod de la Edge Function los exige con
  `min(1)` — pero salen de `cuenta.cliente`, no del form, y la RPC los ignora:
  usa el cliente del vínculo.

### Archivos de la fase
`src/features/cuenta/` (`useCuentaCliente.js`, `auth.js`, `BotonGoogle.jsx`),
`src/features/reservas/persistenciaFlow.js`, y los cambios en
`src/lib/supabase.js`, `useReservaFlow.js`, `ReservaFlow.jsx`,
`ContactSection.jsx`, `pasos/Paso3Plano.jsx`, `pasos/Paso4Datos.jsx`,
`pasos/Paso5Confirmar.jsx`, `mensajes.js` y `telefono.js`.
Todos los textos nuevos viven en `mensajes.js`; siguen valiendo las palabras
prohibidas y el mensaje de "sujeta a disponibilidad" tal como estaban hasta
que entre el pago online.

### Branding del botón de Google
Es el **único botón del cotizador que no es dorado**: las brand guidelines de
Google exigen el logo "G" a cuatro colores sin recolorear sobre fondo blanco o
azul. Forma y tipografía sí son las del sitio (píldora `9999px`, Space
Grotesk 700, uppercase, 11-12px). El dorado queda para el CTA primario que
sigue. No se re-estiliza con el rebranding (pautas de marca de Google).
El SVG del logo está embebido en `BotonGoogle.jsx`, sin CDN.

### Verificación de esta fase
`e2e/cuenta-google.spec.js`: los cuatro estados del Paso 4 con sesión y
`mi_cuenta()` simulados (se siembra el storage de auth-js y se interceptan las
llamadas — **nunca** se hace un login real de Google en un test), y el flow
sobreviviendo a una recarga completa con `?reserva=continuar`. 33 tests en
verde en los tres proyectos, no-regresión incluida.
`e2e/reserva-flow-mock.spec.js` ahora termina en el Paso 4: el recorrido
anónimo no puede pasar de ahí.

### Pendiente de esta fase
- Prueba real con una cuenta de Google sobre la preview (ver más abajo).
- Al terminarla, limpiar desde priusApp los datos `E2E TEST` y los usuarios de
  prueba de Auth.

### Pendiente antes de activar (`config_reservas_publicas.activo = true`)
- Confirmar con priusApp los campos exactos de los payloads de
  `crear-reserva-publica`, `lead-reserva` y la forma de la respuesta de
  `consultar-reserva` — se implementaron con nombres de campo razonables
  (`turnstileToken`, `leadId`, `desde`/`hasta`/`tipoAlquiler`/`unidades`,
  etc.) pero sin el contrato exacto documentado, porque las Edge Functions
  son del lado de priusApp.
- Reemplazar `VITE_TURNSTILE_SITE_KEY` por la clave real.
- Prueba real end-to-end (reservas E2E TEST, lugar tomado con dos pestañas,
  checkbox sin tildar, consulta a n8n) — recién cuando priusApp confirme
  `activo = true` con tarifas E2E cargadas.
- Sumar la URL de preview de `fase4b-reservas` a `ALLOWED_ORIGINS` desde
  priusApp (CORS de las Edge Functions) — no se puede hacer desde este
  repo.
- ✅ **Google ya está habilitado** (18/11/2026): `/auth/v1/settings` devuelve
  `"google": true`, `/authorize?provider=google` redirige a
  `accounts.google.com` con scope `email profile` y `response_type=code`, y el
  signup público por email quedó cerrado (`disable_signup: true`).

## Fase 6B — Reserva con el plano "vista clientes" + Mi cuenta (rama `fase4b-reservas`)

### Overlay con marco fijo
⚠️ **Histórico (12/2026):** el overlay, `ReservaFlow`, `BarraPaso` y los
`pasos/` se borraron; el flujo es `/reservar`. Lo de abajo describe cómo era.
Elegir "Carpas & Sombrillas" en el cotizador abre el flujo como overlay
(`marco/PanelReserva.jsx`, portal a `body`). El cotizador queda abajo, en su
Paso 1, y vuelve ahí al cerrar.
- **Tamaño fijo, igual en los 6 pasos.** Desktop (≥768): hoja blanca de
  `90vw × 88dvh` con máximo `1440 × 920`, radio de 24px y scrim negro al 30%
  con blur, como el modal "vista clientes" del CRM. Mobile: pantalla completa
  con safe areas. `e2e/marco-reserva.spec.js` mide la hoja en cada paso.
- **Cierre:** con la X, con Escape o con click afuera. Si hay datos cargados,
  primero pregunta dentro de la hoja ("¿Salir de la reserva?"). En el Paso 6,
  con reservas pausadas o mientras carga, cierra directo. Cerrar limpia el
  flow guardado.
- **Body lock:** `overflow: hidden` en `html` y `body`, compensando el ancho
  de la barra de scroll. `#root` queda `inert` mientras el overlay está
  abierto.
- **Manrope solo en el overlay:** se pide a Google Fonts la primera vez que
  se abre y pisa también `.font-display` dentro de `.panel-reserva`
  (`marco/marco.css`). Fuera del overlay no cambia nada.

### El marco es `MarcoPlanoClaro` (copia de priusApp, Fase 6A.1)
`ReservaFlow.jsx` monta **un solo** `MarcoPlanoClaro` para los 6 pasos (no se
remonta al cambiar de paso):
1. Header: logo, `selectorFecha` (`marco/SelectorFechas`), `selectorPersonas`
   (`marco/SelectorPersonas`), chips Todo/Carpas/Sombrillas
   (`chipsDeshabilitados` fuera del plano), ↻ (`onRefrescar`, solo en el
   Paso 3) y la X (`onCerrar`, solo en amplia).
2. `barra`: "Paso X de 6 · nombre" con el progreso dorado (`marco/BarraPaso`).
   En mobile lleva la X (por eso en compacta no se pasa `onCerrar`).
3. Cuerpo: `cuerpo="mapa"` en el Paso 3 (el plano); `cuerpo="libre"` en los
   demás (contenido de 640px máximo; el scroll interno es del marco).
   `claseCuerpo="border border-[#EDEDED]"` porque la hoja también es blanca.
4. Footer fijo de 64px (`pieRef`): cada paso declara sus botones con
   `<PiePaso izquierda centro derecha>`, que los dibuja ahí por portal
   (`ContextoPieMarco` envuelve al marco).
- **Fechas y personas:** el Paso 2 ("Fechas y personas") aparece en el cuerpo
  solo la primera vez. Después se cambian desde el header en los Pasos 3 y 4;
  desde el 5 quedan fijas.
  - **Selector de fechas:** pill de 40px con `‹ fecha ›`. Las flechas mueven
    un día y solo aparecen con alquiler por día. Tocar la fecha abre
    react-day-picker: popover en desktop, hoja desde abajo en mobile. Valida
    igual que el Paso 2 (`reglasFechas.js`): tipo de alquiler y tarifa.
  - **Cambiar fechas conserva la selección.** El plano la suelta con
    `MENSAJE_UNIDAD_OCUPADA_EN_FECHAS` si no está libre en el rango nuevo.
    Desde el Paso 4 se vuelve al plano.
  - **Pill de personas** (se aplica con "Aplicar"): grupo grande sale a
    consulta; si cambia cuántas unidades hacen falta, se busca o se suelta la
    vecina. Desde el Paso 4 vuelve al plano si cambia la cantidad de unidades.
- `tailwind.config.js` tiene `darkMode: 'class'` (y nunca se pone la clase):
  las variantes `dark:` del plano solo valen en el CRM.
- `eslint.config.js` no tiene excepciones para `src/components/plano/`: desde
  la 6A.2 la carpeta pasa `react-hooks/immutability` (priusApp la corre como
  error; el viewport se conecta con `encuadre.setViewport`, nunca asignando
  `viewportRef.current` desde afuera).

### Plano "vista clientes" en vivo (Paso 3)
`pasos/Paso3Plano.jsx` exporta el hook **`usePaso3Plano`** (no un componente:
el mapa tiene que ser el `children` directo del marco). Devuelve `plano`
(`PlanoClaro` + `CeldaClara`), `leyenda`, `aviso`, `pie`, `cargando`,
`refrescando` y `refrescar`; con `activo` en false no consulta nada.
- **Celdas:** libre blanca, ocupada negra (no seleccionable), elegida dorada,
  sugerida con borde dorado; filtrada por chip atenuada y la que coincide con
  aro dorado. `tamano="compacta"` en amplia, `"tactil"` (44×36) en mobile.
  Cada casilla lleva `data-celda="carpa-19"` y `data-estado`.
- **Ocupación en vivo** (`useDisponibilidad`): `disponibilidad_publica` para
  el rango del header, Broadcast `disponibilidad`/`cambio` con debounce de
  500 ms, al volver el foco a la pestaña, cada 60 s y con el botón ↻.
  `cargando` es solo la primera carga (el marco desmonta el mapa); los
  refrescos y los cambios de fecha dejan el mapa y prenden `refrescando`.
  Mientras llegan los datos de fechas nuevas, los toques se ignoran.
- **Reglas que se mantienen:** vecina sugerida, capacidad, grupo grande,
  deselección con aviso si lo elegido pasa a ocupado.
- **El primer toque acerca** (mobile, o tablet con puntero grueso): si la
  escala del mapa es menor a la cómoda (`tactil` 1, `compacta` 1.8), el toque
  hace `mapaRef.acercarEn()` en ese punto y muestra "Tocá de nuevo para
  elegir". Con mouse, el click elige directo.
- **Leyenda:** `marco/LeyendaPlano.jsx`, en el slot `leyenda` del marco (6A.2):
  a la derecha de la fila "Pasillo A · B · C", en el flujo del layout. En
  amplia, una línea; en compacta, 2×2 para no cortar el rótulo. `aviso` queda
  solo para los toasts del plano.
- **Tests:** las casillas se buscan dentro de `[data-cuerpo-marco]` y el marco
  por `[data-marco-plano]` (atributos estables de la carpeta, 6A.2), nunca por
  clases o estructura.
- `CeldaPublica` (Glass Dark) ya no se usa; sigue en la carpeta porque es
  copia exacta. Se borraron `PlanoInteractivo.jsx`, `plano-glass.css` y el
  `MarcoReserva` provisorio. El CSS del plano (`.plano-rotable`,
  `.plano-contra`, `.plano-ola`) está en `marco/plano-claro.css`.

### Cuenta en el navbar (Tarea 4 + ajuste del header)
`src/features/cuenta/ChipCuenta.jsx` va montado en las dos cabeceras de
`Navbar.jsx`. Toma el dibujo del botón de al lado en cada estado del navbar
(transparente, oscuro o claro). Lo que muestra sale de
`src/features/cuenta/datosCuenta.js`, que son funciones puras con
`datosCuenta.test.js`.

**Orden del header.**
- Desktop (≥768): logo · navegación · RESERVÁ · cuenta. La cuenta es el
  último elemento y su menú se abre alineado a la derecha.
- Mobile (rebranding 12/2026): logo · RESERVÁ · burger. RESERVÁ queda a la
  vista (11px); **la cuenta va adentro del burger**, debajo de las 3
  secciones, como un bloque "Tu cuenta" con el mismo dibujo de filas
  (`ChipCuenta variante="menu"`): "Ingresar" sin sesión; con sesión, foto,
  nombre y email, y Mi cuenta, Mis reservas y Cerrar sesión (cada fila
  ≥44px, y tocarla cierra el burger). Con vínculo pendiente, el punto dorado
  va sobre el burger.
- El menú desplegable mobile no repite RESERVÁ ni WhatsApp.
- **Se sacó el botón "Contacto" (WhatsApp) del header.** WhatsApp sigue en el
  cotizador, el footer y la sección de contacto.

**Cuenta.**
- **Sin sesión:** "Ingresar", una píldora secundaria (contorno, no dorada) del
  mismo alto y tipografía que RESERVÁ.
  - El texto se ve desde `xl` (1280). Por debajo, solo el ícono.
  - Llama a `iniciarSesionGoogle({ volverA: urlDeEstaPagina() })` y vuelve a la
    misma página, sin `?reserva=continuar`.
  - Si vuelve con error y no hay flow de reserva guardado, el navbar muestra el
    mensaje en un aviso (7 s).
- **Con sesión:** foto de Google (`avatar_url`/`picture`, o la inicial en
  dorado), nombre y, si hoy tiene una unidad vigente, "Mariana · Carpa 133"
  (desktop; en mobile, adentro del burger).
  - Para la unidad se usa cualquier tipo de alquiler, con prioridad
    temporada (`unidadDeHoy`). Sin unidad hoy, solo el nombre.
  - El nombre se ve desde `xl` (máximo 140px, cortado). Por debajo de `xl`,
    solo la foto.
  - El menú tiene Mi cuenta (`/mi-cuenta`), Mis reservas
    (`/mi-cuenta/reservas`) y Cerrar sesión.
- **Pendiente:** nombre de Google (nunca el del cliente existente), punto
  dorado sobre la foto y, en el menú, "Tu cuenta se confirma en recepción".

**Sin superposición.** El header desktop es una grilla
`grid-cols-[1fr_auto_1fr]`.
- Mientras el grupo de la derecha entra en su mitad, la navegación queda
  centrada como en producción.
- Si no entra, la columna crece y la navegación se corre solo lo necesario.
  Pasa entre 768 y 1023px, y con el chip con nombre y unidad a 1440.
- Por debajo de `lg` los links usan `px-2`. Siempre van en una línea
  (`whitespace-nowrap`).
- Esto resuelve la superposición previa de la navegación con
  "Contacto"/"RESERVÁ" entre 768 y 1024px.
- `/mi-cuenta` y `/r/` (`CabeceraPagina`) usan el mismo orden: RESERVÁ y
  después la cuenta.

**Tests.** `navbar-cuenta.spec.js` corre en 5 proyectos: mobile-360,
mobile-390, `tablet-768`, `desktop-1024` y desktop-1440. Los dos del medio
solo corren este spec.
- Verifica que en mobile RESERVÁ y la cuenta se ven sin abrir el burger.
- Verifica que ningún elemento del header se pisa con otro: en cada proyecto,
  y con un barrido de 320 a 1920px en desktop-1440. Lo hace en los 3 estados,
  arriba y scrolleado.
- Las capturas de no-regresión del navbar (`e2e/navbar-cuenta.spec.js-snapshots/`)
  cubren sin sesión, confirmado y pendiente, arriba y scrolleado, en los 5
  anchos.
- La baseline `landing-completa` se actualizó solo en la franja del header.
  El resto de la imagen es la baseline anterior, porque el video de la
  sección de eventos cambia en cada captura.
- **Fuera de este repo:** las Redirect URLs de Supabase tienen que aceptar
  `<origen>/**` (no solo `/?reserva=continuar`); si no, Supabase vuelve a la
  Site URL. Lo usan "Ingresar" del navbar, `/mi-cuenta` y `/r/:codigo`.

### Sección Mi cuenta (`/mi-cuenta`, Tarea 5)
`src/pages/MiCuenta.jsx` + `src/features/cuenta/pagina/`.

**Diseño: réplica 1:1 de Bolt (rebranding 12/2026).** La fuente de verdad es
`referencia-bolt/AccountApp.reference.jsx` + `mi-cuenta.reference.css`
(carpeta en `.gitignore`). El CSS está copiado tal cual en
`src/styles/mi-cuenta.css`, **todo scopeado bajo `.prius-account`** (clases
genéricas como `.tabs`, `.avatar` o `.topbar` pisarían la landing). Se importa
solo desde `pagina/ShellCuenta.jsx`. Los resets genéricos (`box-sizing`,
`font: inherit` de `a`/`button`, `cursor`, `color` de links) van con
`:where(.prius-account)`, especificidad cero: con `.prius-account a` le
ganaban a las utilidades de Tailwind de componentes compartidos (BotonGoogle
salía a 16px y en 375px se partía). No convertirlo a Tailwind: los valores
son exactos, y en Mi cuenta se respetan los tamaños de la referencia (hay
textos de 8–10px a propósito; el piso de 11px es solo de la landing). Lo que
Bolt no tenía (filas, detalle, QR real, badges por estado) va en la sección
"Extensiones" al final del mismo CSS.
- `ShellCuenta.jsx`: el `Navbar` de la landing (desde 12/2026; la topbar de
  Bolt y su menú se borraron), hero oscuro con la foto (sin los orbes dorados)
  y footer. Avatar: foto de Google con `referrerPolicy="no-referrer"` y
  fallback a las iniciales sobre el degradé neutro. Lo usan `/mi-cuenta` y
  `/r/:codigo` (`CabeceraPagina` ya no existe).
- **Ocultos hasta que existan:** el info-strip de consumos y la card
  "Recomendado para vos". El `.info-strip` se usa para el aviso de vínculo
  pendiente (sin botón). "Tu estadía" solo con un dato real. La banda teal
  "Tu Prius en el bolsillo" solo cuando hay un QR de reserva.
- **Tabs en la URL:** `/mi-cuenta/hoy` (default), `/unidad`, `/reservas`,
  `/pedidos`, `/actividades`; el detalle con QR en
  `/mi-cuenta/reservas/<codigo>`.
- **Tarjeta "Tu pase Prius"** (izquierda; arriba en mobile, `TarjetaQR.jsx`):
  1. Reserva web activa en curso o la próxima (`reservaParaQR`): su QR real
     (la URL de `/r/<codigo>`) en `.qr-frame`, el código en `.qr-code`, el
     estado en `.qr-badge` (confirmada en gold-soft; preconfirmada, vencida y
     cancelada en chip neutro), "Mostrá este QR en recepción" y "Copiar
     código". **Nunca un QR ni un código inventado.**
  2. Sin reserva web pero con una unidad vigente (solo vínculo confirmado,
     cualquier tipo, hoy y temporada primero): "Carpa 133 · Temporada" sin QR
     y "Tu QR personal para pedidos y actividades llega pronto".
  3. Sin nada: el marco con el placeholder y "Reservar".
  - Debajo, siempre: avatar, nombre y email (no hay "Miembro desde").
- **Hoy:** reservas web de hoy y la unidad vigente hoy (sin repetir una que ya
  es reserva web). **Mi unidad:** `unidades_vigentes`. **Reservas:**
  `reservas_web` con código, badge (los mismos textos que `/r/`,
  `pagina/estadoReserva.jsx`), unidades, fechas, total y saldo.
- **Pedidos y Actividades:** solo el `.empty-state` "Próximamente…", sin
  botón y sin datos de ejemplo. Mi unidad sin unidad: "Todavía no tenés una
  unidad asignada".
- **Estados:** cargando = la misma grilla con skeletons `#EBECE9` (sin
  spinner); error = `.empty-state` con "No pudimos cargar tu cuenta" y
  "Reintentar" (`refrescar()`); sin sesión = `.empty-state` "Ingresá a tu
  cuenta" con `BotonGoogle` (sin re-estilizar). Error y sin sesión van
  centrados con el mismo ancho que las cards de `/r/:codigo` (`.public-wrap`).
- **Filas** (reservas y unidades): el lenguaje de `.lower-cards article`, con
  etiqueta "RESERVA"/"UNIDAD", `h3` "PRIUS-XXXXXX · Carpa 19", detalle en
  `#8C969A`, saldo en `#94741C` y, a la derecha, badge y flecha. La de reserva
  es link al detalle.
- **Detalle** `/mi-cuenta/reservas/:codigo`: "← Volver a mis reservas" y la
  misma grilla de 252px: a la izquierda "Tu pase Prius" con el QR de ESA
  reserva y "Descargar QR"; a la derecha los datos, "Compartir por WhatsApp"
  y "Cómo llegar". Sin tabs.
- **⚠️ El QR personal rotativo, los pedidos y las actividades son de la fase
  de recreación** (el QR necesita firma del servidor). No inventar nada acá.
- **Sin sesión:** "Ingresá con Google", que vuelve a la misma pestaña.
- **Vínculo pendiente:** solo sus reservas web (las de esa cuenta) y el aviso
  "Tu cuenta se confirma en recepción"; nada del cliente existente.
- **Datos:** solo `mi_cuenta()` vía `useCuentaCliente`. Se refresca al entrar
  a la sección (una vez por usuario) y al confirmar una reserva (Listo de `/reservar`).
  `reservas_web` sale siempre de esta cuenta (`codigos_reserva.user_id`,
  priusApp `3c64b68`), también con vínculo `pendiente` y `ninguno`.
- `e2e/mi-cuenta.spec.js`: cada tab con confirmado con unidad, confirmado sin
  unidad y pendiente, más sin sesión y la tarjeta de unidad sin QR. Casos
  "Bolt ·": con reserva (QR, badge, Copiar código, colores exactos de la
  referencia), sin reserva, sin sesión, vínculo pendiente y la barra (anclas,
  popover, menú mobile, Cerrar sesión).

### `/r/:codigo` y Paso 6 (Tarea 6)
- **Listo** (`/reservar/listo`, antes el Paso 6): "Ver en mi cuenta" lleva a
  `/mi-cuenta/reservas/<codigo>`; "Volver al inicio", a la landing.
- **`/r/:codigo`:** con sesión y la reserva en `reservas_web` de esa cuenta,
  redirige (`replace`) a `/mi-cuenta/reservas/<codigo>` sin consultar nada.
  Si no hay sesión o no es suya, sigue siendo la página pública con datos
  mínimos (`consultar-reserva`; la usan el QR y el link compartido),
  dentro del mismo shell de Mi cuenta (Bolt, `.detail-card`). Debajo, "Ingresá para ver todas
  tus reservas" (o "Ver mis reservas" si la sesión es de otra cuenta).
- `/#contacto` desde otra página baja a la sección (`LandingPage.jsx`).

### Tests
- `e2e/soporte.js` reúne los helpers de sesión, flow y mocks simulados, y
  `tocarCelda()` (en mobile toca dos veces si el primer toque acercó).
- La config se simula fija: con la sesión simulada, supabase-js manda el JWT
  falso y PostgREST rechazaba la lectura real.
- Los tests de "pausadas" de `reserva-flow.spec.js` simulan `activo=false`,
  porque la base real ya está en `true`.
- Playwright vacía `test-results/` en cada corrida: las capturas
  (`marco-*`, `plano-*`, `mi-cuenta-*`, `r-codigo-*`) son de la última.

### Pedido a priusApp en la 6A.2 (resuelto, `6e8aaaf`)
Slot `leyenda`, `data-marco-plano` / `data-cuerpo-marco` siempre, y la
carpeta pasando `react-hooks/immutability`. Ya aplicado acá: la leyenda salió
de `aviso` y no queda ninguna excepción de lint para la carpeta.

## Mi Prius — la entrada en una pantalla (30/12/2026)

`/mi-prius` es lo que abre el QR de las carpas (`/q`). En el celular (<768px, y
apaisado) **no scrollea nunca**, ni a lo alto ni a lo ancho: mide `100dvh`.
- Clase `mp-entrada` (prop `entrada` de `ShellCuenta`, solo la entrada) y su
  bloque al final de `mi-prius.css`. `Navbar` con `bajo` (64px en vez de 96px).
- Orden: hero bajo, franja de Google (o aviso de pendiente / completar datos),
  La Boyita y Mercado Playa a lo ancho, y lo personal en 2x2. Las tarjetas se
  reparten el alto que sobra; si falta alto, se ocultan primero las bajadas.
- El form de completar datos (cuenta nueva) arranca cerrado en el celular: se
  abre desde su botón, ocupa el lugar de las tarjetas y scrollea por dentro.
- Todas las secciones de Mi Prius (`/mi-prius/*` con `ShellCuenta`) llevan el
  mismo header y hero compactos (prop `miPrius`, clase `mp-compacto`); esas sí
  scrollean. En Mi Prius el header no lleva RESERVÁ (`sinReserva`): el que entra
  ya está en el balneario. `/r/:codigo` y `/reservar` no cambian; la carta de
  cada local (`/mi-prius/pedir/:local`) conserva su propia cabecera.
- Si se agrega una tarjeta o un aviso, tiene que seguir entrando en todos los
  tamaños de `e2e/mi-prius-una-pantalla.spec.js` (320x454 a 430x932 y apaisados,
  en los cuatro estados de la cuenta). Tablet y desktop no cambian.
- Mientras no se sabe el estado de La Boyita (cargando o sin señal), su tarjeta
  se puede tocar y dice "Ver la carta"; nunca "Próximamente".
- Mercado Playa sigue en "Próximamente" (`locales.activo = false`).

## Mi Prius — pedidos a locales: WhatsApp o pantalla (12/2026)

`/mi-prius/pedir/:local` (`src/features/pedidos/pagina/PedirLocal.jsx`). El
pedido se crea solo con `crear_pedido_local()` (precios y total del servidor).
Cómo lo recibe el local lo dice `locales.recibe_por` (`'whatsapp'` o
`'pantalla'`; está en `COLUMNAS_LOCAL` de `api.js`), y la respuesta ok de la RPC
trae `recibe_por` (con `'pantalla'`, `whatsapp` viene null). Qué hacer con cada
respuesta lo decide **`resolverEnvio()` en `envio.js`** (función pura, testeada
en `pedidos.test.js`; e2e en `mi-prius-pedidos.spec.js`):

| Respuesta | Por WhatsApp (Mercado Playa, hoy La Boyita) | Por pantalla |
|---|---|---|
| ok | abre wa.me con el mensaje (`mensaje.js`) y código; la confirmación se ve al volver | sin WhatsApp: "Pedido `<código>` enviado al café" con el resumen y "Te lo llevamos a `<unidad>`", en el momento |
| red | abre wa.me igual, precios de la carta y sin código | "No pudimos enviar el pedido. Revisá tu conexión y probá de nuevo." en el checkout; el carrito queda como estaba |
| negocio (`ok:false`, p. ej. `PANTALLA_DESCONECTADA`, `LIMITE_PEDIDOS`) | el `mensaje` de la RPC, sin WhatsApp | ídem |

- El botón dice "Enviar pedido por WhatsApp" o, por pantalla, "Enviar pedido".
- `estadoLocal()` (`horario.js`) usa la misma regla que la RPC: un local por
  pantalla no necesita `whatsapp` para estar abierto; por WhatsApp sin número
  sigue siendo "Próximamente".
