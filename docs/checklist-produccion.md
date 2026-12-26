# Checklist de producción — Mi Prius + fase 4B (lunes 21/12/2026)

Se publica **toda** la rama `fase4b-reservas` con las reservas online **apagadas del lado de la web**: el build de `main` resuelve `VITE_RESERVAS_ONLINE=off` solo (`CF_PAGES_BRANCH=main`, ver `src/lib/resolverFlags.js` y CLAUDE.md). **`config_reservas_publicas.activo` no se toca** (la usa el preview, que comparte la base). Rama de producción en Cloudflare Pages: `main`.

> Nada de esto se ejecuta solo. Cada paso con SQL o con push lo corre o lo aprueba el dueño.

## 0. Antes de mergear (rollback listo)

- [ ] ID del deployment de producción actual (Cloudflare Pages → `priusplayagrande` → Deployments → el que dice *Production*): `____________________`
      Para volver atrás: *Rollback to this deployment* sobre ese ID (no hace falta tocar git).
- [ ] Tag del estado actual de producción, en beachFlow:
      ```bash
      git fetch origin
      git tag pre-fase4b-prod origin/main
      git push origin pre-fase4b-prod   # solo con OK
      ```
- [ ] `pnpm install && pnpm test && pnpm build` en verde sobre la rama a mergear.
- [ ] `E2E_PORT=5190 pnpm run test:e2e` en verde (5173 suele estar ocupado por el dev server de priusApp).

## 1. Base de datos (proyecto "Prius App", `oslbsnwccchdxmbjhhcg`)

Estado al 22/12:

| Migración | Estado |
|---|---|
| `mi_prius_locales_carta_pedidos` (Parte C) | ✅ aplicada (versión `20261222041326`) |
| `mi_prius_regla_2b_unidad` (Parte F) | ✅ aplicada (versión `20261222191004`) |

- [ ] **Parte F**: correr `aplicar_regla_2b_manual.sql` (entregado aparte; es la migración de priusApp `20261218195500_mi_prius_regla_2b_unidad.sql` + su registro en el historial) en el SQL Editor (una transacción; registra la migración en `supabase_migrations.schema_migrations`; si ya estaba aplicada, corta sin hacer nada).
- [ ] **Verificación**: correr `verificar_mi_prius_real.sql` (entregado aparte; es `supabase/tests/20261218_mi_prius_pruebas.sql` de priusApp + la consulta de permisos; termina en error a propósito → no deja nada). Todas las líneas `OK`, cero `ERROR`, y los permisos:
  - `fn_cuenta_completar` (una sola, 9 argumentos), `fn_nombres_coinciden`, `fn_nombres_normalizar`, `fn_clientes_cuentas_evento`: solo `postgres` y `service_role`.
  - `completar_cuenta`, `confirmar_cuenta_web`, `mi_cuenta`: `authenticated` sí, `anon` no.
  - `crear_pedido_local`, `rangos_unidades`: `anon` y `authenticated`.
  - `pedidos_locales`: `authenticated` solo `SELECT` y `UPDATE (estado)`; `anon` nada. La secuencia de `numero`, sin permisos para `anon`/`authenticated`.
- [ ] En priusApp, renombrar los archivos de migración a la versión real del historial y commitear (`chore(db): alinear nombres de migraciones con el historial`).
- [x] ~~Interruptor de reservas en la base~~ (24/12: **reemplazado** por `VITE_RESERVAS_ONLINE`, del lado de la web; `activo` queda en `true` para el preview).

## 2. Cloudflare Pages (variables de producción)

- [ ] `VITE_PAGO_ONLINE_MODO=off` (o sin definir: el default es `off`). **Nunca** `simulado` en producción.
- [ ] `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_N8N_WEBHOOK_URL`: las mismas de hoy.
- [ ] `VITE_TURNSTILE_SITE_KEY`: la clave real del sitio (no la de prueba `1x000…AA`).
- [ ] `VITE_RESERVAS_ONLINE` y `VITE_PAGO_ONLINE_MODO`: **sin cargar** en Production (se resuelven `off` solas en `main`). Cargarlas solo para forzar un valor.
- [ ] Ninguna service role key en variables `VITE_*` (todo `VITE_*` termina en el bundle público).

## 3. Supabase Auth

- [ ] Redirect URLs con **los dos** dominios: `https://priusplayagrande.com.ar/**` y `https://www.priusplayagrande.com.ar/**` (además de los de Preview y localhost que ya están).
- [ ] No se agrega redirección www ↔ sin www por ahora (queda para después del lanzamiento).

## 4. Redirecciones (en `public/_redirects`, van con el deploy)

| Desde | Hacia | Código |
|---|---|---|
| `/mi-cuenta` | `/mi-prius` | 301 |
| `/mi-cuenta/*` | `/mi-prius/:splat` | 301 |
| `/q` y `/Q` (QR de la placa) | `/mi-prius?origen=qr` | 302 |

El mismo comportamiento existe del lado del cliente (React Router), por si el navegador cachea algo viejo.

## 5. Activar La Boyita (cuando estén el número y la carta)

1. Logo en `public/brand/laboyita/logo.svg` (commit + deploy). Sin logo, la pantalla muestra la inicial.
2. Carta: completar `data/carta-laboyita.csv` (borrar las filas `EJEMPLO`) y cargarla con la service role **local**, nunca commiteada:
   ```bash
   # SUPABASE_SERVICE_ROLE_KEY en el entorno o en .env.local (ignorado por git)
   node scripts/cargar-carta.mjs data/carta-laboyita.csv laboyita            # muestra qué haría
   node scripts/cargar-carta.mjs data/carta-laboyita.csv laboyita --aplicar  # escribe
   ```
3. Encenderla (SQL Editor):
   ```sql
   update public.locales
      set activo = true,
          whatsapp = '549223XXXXXXX',   -- internacional, sin '+'
          abre = '09:00', cierra = '20:00'  -- o null/null sin restricción; cierra < abre = cruza la medianoche
    where id = 'laboyita';
   ```
   Mientras `activo = false` o `whatsapp` es null, Mi Prius la muestra como **Próximamente** (no como error).

## 6. QA de regresión y verificación antes del merge a `main`

- [ ] Landing: hero, servicios (Gastronomía con Mercado Playa y La Boyita; **sin eventos**), Mercado Playa, opiniones, partners, footer; navbar desktop y mobile. En el build de `main`, RESERVÁ lleva al cotizador (`/#contacto`) **sin** la píldora "Próximamente".
- [ ] Cotizador: **3 opciones** (Carpas & Sombrillas, Cabinas & Lockers, Otra consulta; "Eventos" salió en 12/2026). "Carpas & Sombrillas" (con reservas apagadas) sigue al Paso 2 → envío → **llega a n8n** → **aparece la fila en `leads`** del CRM. Esta prueba la hace el dueño a mano: **nunca se manda un lead de prueba desde una sesión automatizada**.
- [ ] `/reservar` (y `/reservar/*`): "Reservas online · Próximamente" en el shell de la página, con `<meta name="robots" content="noindex">`, "Pedir cotización" (cotizador) y WhatsApp (`wa.me/542235765482`).
- [ ] Login con Google (en los dos dominios si Preview lo permite) y vuelta a la misma página.
- [ ] Mi Prius: entrada `/mi-prius` sin sesión (candados), con sesión confirmada, pendiente y sin vínculo (form con la unidad). Cada pestaña: Hoy, Mi unidad, Reservas, Pedidos, Actividades; detalle de una reserva.
- [ ] `/r/PRIUS-…` de una reserva real: página pública y, con sesión de esa cuenta, redirección a `/mi-prius/reservas/…`.
- [ ] Redirecciones: `/mi-cuenta` responde **301 a `/mi-prius`** (no un 200 directo), igual `/mi-cuenta/reservas` → `/mi-prius/reservas`; `/q` y `/Q` → 302 a `/mi-prius?origen=qr`.
- [ ] Fallback 404: una URL inexistente (`/cualquier-cosa`) vuelve a la landing; una ruta profunda recargada (`/mi-prius/reservas`) no da 404.
- [ ] `robots.txt`, `sitemap.xml` y los legales son los archivos reales (no el `index.html` de la SPA).
- [ ] **Analítica** (aclarado el 24/12):
  - **Cloudflare Web Analytics está activo en producción**: lo inyecta Cloudflare en el edge, solo para los navegadores (se ve la request al beacon de `static.cloudflareinsights.com` en la pestaña Network). Por eso **no está en el repo ni aparece con `curl`**, y el merge no lo afecta. Para verificarlo: abrir el sitio en el navegador y buscar `cloudflareinsights` en Network.
  - **GTM nunca se instaló**: no hay contenedor. Queda pendiente para cuando Balta cree el contenedor (`GTM-XXXX`); recién ahí se agrega el snippet a `index.html`. Los eventos que la web ya arma (`qr_escaneo`, `pedido_generado`, `src/lib/dataLayer.js`) son un no-op hasta entonces.
- [ ] Escanear la placa impresa con 2–3 celulares (iOS y Android) y llegar a `/mi-prius?origen=qr`.
- [ ] Lighthouse mobile: `/mi-prius/pedir/laboyita` ≥ 90 y `/mi-prius` ≥ 80 (no se pudo medir localmente: no hay Lighthouse instalado).

## 7. Pendientes de decisión (no bloquean)

- **Quién confirma cuentas web**: hoy `confirmar_cuenta_web()` exige `es_admin()` (superadmin/admin). Para permitirlo a todo el personal activo, cambiar en esa función `if not es_admin()` por `if not usuario_activo()` (una migración de una línea; no se tocó).
- **CRM (priusApp)**: la pantalla de confirmación de cuentas web puede mostrar `clientes_cuentas.metodo` (`unidad` = "por unidad"), `unidad_declarada` ("carpa 107"), `nombre_declarado` y `telefono_declarado`, y el `copiados` que devuelve `confirmar_cuenta_web()`.
- **Agujeros de los precintos** de la placa: no están en el troquel (falta el diámetro); van centrados a 7 mm de los bordes superior e inferior.
