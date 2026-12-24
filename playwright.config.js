import { defineConfig, devices } from '@playwright/test'

// Mismo patrón que priusApp: channel 'chrome' (el Chrome instalado, no el
// Chromium propio de Playwright) y los tres proyectos obligatorios, más 768
// y 1024 para el header.
//
// El puerto es configurable porque 5173 es también el default del dev server
// de priusApp: si el CRM está levantado, la suite corría contra esa app sin
// avisar. Default igual que siempre; para no pisarlo: E2E_PORT=5180 pnpm run test:e2e
const PORT = process.env.E2E_PORT ?? '5173'
const BASE_URL = `http://localhost:${PORT}`
// Simulador de pago (12/2026): un segundo dev server con
// VITE_PAGO_ONLINE_MODO=simulado, en el puerto siguiente. Solo lo usan los
// proyectos `simulado-*` (e2e/pago-simulado.spec.js); el resto corre sin la
// variable, como en producción.
const PORT_SIMULADO = process.env.E2E_PORT_SIMULADO ?? String(Number(PORT) + 1)
const BASE_URL_SIMULADO = `http://localhost:${PORT_SIMULADO}`
const SOLO_SIMULADO = /pago-simulado[^/]*\.spec\.js/
// Producción (12/2026): el build de main (CF_PAGES_BRANCH=main → reservas
// online apagadas en la web, sin simulador) servido con `vite preview`, en el
// puerto E2E_PORT + 2. Solo lo usa el proyecto `produccion` (produccion.spec.js).
const PORT_PRODUCCION = process.env.E2E_PORT_PRODUCCION ?? String(Number(PORT) + 2)
const BASE_URL_PRODUCCION = `http://localhost:${PORT_PRODUCCION}`
const SOLO_PRODUCCION = /produccion\.spec\.js/
const NI_SIMULADO_NI_PRODUCCION = [SOLO_SIMULADO, SOLO_PRODUCCION]

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    channel: 'chrome',
  },
  webServer: [
    {
      command: `pnpm run dev --port ${PORT} --strictPort`,
      url: BASE_URL,
      reuseExistingServer: true,
      timeout: 30000,
    },
    {
      command: `pnpm run dev --port ${PORT_SIMULADO} --strictPort`,
      url: BASE_URL_SIMULADO,
      reuseExistingServer: true,
      timeout: 30000,
      env: { VITE_PAGO_ONLINE_MODO: 'simulado' },
    },
    {
      command: `pnpm exec vite build --outDir dist-produccion --emptyOutDir && pnpm exec vite preview --outDir dist-produccion --port ${PORT_PRODUCCION} --strictPort`,
      url: BASE_URL_PRODUCCION,
      reuseExistingServer: false,
      timeout: 120000,
      env: { CF_PAGES_BRANCH: 'main' },
    },
  ],
  projects: [
    {
      name: 'mobile-360',
      testIgnore: NI_SIMULADO_NI_PRODUCCION,
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 }, hasTouch: true },
    },
    {
      name: 'mobile-390',
      testIgnore: NI_SIMULADO_NI_PRODUCCION,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    // Tablet y desktop angosto: solo el header (navbar-cuenta.spec.js). Es
    // donde la navegación se pisaba con el grupo de la derecha.
    {
      name: 'tablet-768',
      testMatch: /navbar-cuenta\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'desktop-1024',
      testMatch: /navbar-cuenta\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 800 } },
    },
    {
      name: 'desktop-1440',
      testIgnore: NI_SIMULADO_NI_PRODUCCION,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    // Con VITE_PAGO_ONLINE_MODO=simulado: solo el spec del simulador.
    {
      name: 'simulado-360',
      testMatch: SOLO_SIMULADO,
      use: { ...devices['Desktop Chrome'], baseURL: BASE_URL_SIMULADO, viewport: { width: 360, height: 800 }, hasTouch: true },
    },
    {
      name: 'simulado-390',
      testMatch: SOLO_SIMULADO,
      use: { ...devices['Desktop Chrome'], baseURL: BASE_URL_SIMULADO, viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    {
      name: 'simulado-1440',
      testMatch: SOLO_SIMULADO,
      use: { ...devices['Desktop Chrome'], baseURL: BASE_URL_SIMULADO, viewport: { width: 1440, height: 900 } },
    },
    // Build de producción (CF_PAGES_BRANCH=main): solo produccion.spec.js, a 1440 y 390.
    {
      name: 'produccion',
      testMatch: SOLO_PRODUCCION,
      use: { ...devices['Desktop Chrome'], baseURL: BASE_URL_PRODUCCION, viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'produccion-390',
      testMatch: SOLO_PRODUCCION,
      use: { ...devices['Desktop Chrome'], baseURL: BASE_URL_PRODUCCION, viewport: { width: 390, height: 844 }, hasTouch: true },
    },
  ],
})
