import { test, expect } from '@playwright/test'
import { CONFIG, CUENTAS, prepararPagina } from './soporte'

// Producción (12/2026): el build de main (CF_PAGES_BRANCH=main) sale con las
// reservas online apagadas del lado de la web (VITE_RESERVAS_ONLINE=off) y sin
// el simulador. Corre contra `vite preview` de ese build (proyectos
// `produccion` y `produccion-390`). La config de la base se simula ACTIVA a
// propósito: el interruptor es el de la web, no config_reservas_publicas.

const CONFIG_ACTIVA = { ...CONFIG, activo: true }
const mobile = (page) => page.viewportSize().width < 768

test('los "Reservá" llevan al cotizador (#contacto), sin "Próximamente"', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: null, config: CONFIG_ACTIVA })
  await page.goto('/')
  const reserva = page.locator('header:visible [data-reserva-navbar]')
  await expect(reserva).toBeVisible()
  await expect(reserva.locator('[data-proximamente]')).toHaveCount(0)
  await reserva.click()
  await expect(page).not.toHaveURL(/\/reservar/)
  await expect(page.locator('#contacto')).toBeInViewport({ ratio: 0.1 })

  // Desde Mi Prius: a /#contacto de la landing.
  await page.goto('/mi-prius')
  await page.locator('header:visible [data-reserva-navbar]').click()
  await expect(page).toHaveURL(/\/#contacto$/)
  await expect(page.locator('#contacto')).toBeInViewport({ ratio: 0.1 })
})

test('cotizador: "Carpas & Sombrillas" vuelve a ser una consulta (Paso 2 → n8n), como en main', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: null, config: CONFIG_ACTIVA })
  await page.goto('/#contacto')
  const carpas = page.locator('#contacto').getByRole('button', { name: /Carpas & Sombrillas/ })
  await expect(carpas.locator('[data-proximamente]')).toHaveCount(0)
  await carpas.click()
  await expect(page).not.toHaveURL(/\/reservar/)
  await expect(page.locator('#contacto input[name="nombre"]')).toBeVisible()
})

test('/reservar*: "pausadas" en el shell, noindex y sin la opción de Mercado Pago', async ({ page }) => {
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null, config: CONFIG_ACTIVA })
  for (const ruta of ['/reservar', '/reservar/lugar', '/reservar/confirmar', '/reservar/pago']) {
    await page.goto(ruta)
    await expect(page.locator('[data-reservas-pausadas]')).toBeVisible()
    await expect(page.locator('[data-hoja-reservar]')).toBeVisible()
    await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(1)
    await expect(page.getByText('Pagar online con Mercado Pago')).toHaveCount(0)
    await expect(page.locator('[data-franja-simulacion]')).toHaveCount(0)
  }
  // La salida a consulta sigue andando.
  await page.locator('[data-reservas-pausadas]').getByRole('button').first().click()
  await expect(page).toHaveURL(/\/#contacto$/)
  // Fuera de /reservar no queda el noindex.
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(0)
  expect(errores).toEqual([])
})

test('Mi Prius sigue andando: entrada, pestañas con sesión y "Reservar ahora" al cotizador', async ({ page }) => {
  await prepararPagina(page, { cuenta: { ...CUENTAS.confirmado, unidades_vigentes: [], reservas_web: [] }, flow: null, config: CONFIG_ACTIVA })
  await page.goto('/mi-prius')
  await expect(page.locator('[data-centro-mi-prius]')).toBeVisible()
  await page.goto('/mi-prius/reservas')
  await expect(page.locator('.dashboard-heading h2')).toHaveText('Reservas')
  const reservar = page.locator('main [data-vacio]').getByRole('link', { name: /Reservar ahora/ })
  await expect(reservar).toHaveAttribute('href', '/#contacto')
  await expect(reservar.locator('[data-proximamente]')).toHaveCount(0)
  if (!mobile(page)) await expect(page.locator('[data-tarjeta-qr="vacia"]').getByRole('link', { name: /Reservar/ })).toHaveAttribute('href', '/#contacto')
})

test('robots.txt, sitemap.xml y los legales son los archivos reales (no el index.html de la SPA)', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.ok()).toBe(true)
  expect(await robots.text()).toMatch(/Sitemap: https:\/\/www\.priusplayagrande\.com\.ar\/sitemap\.xml/)
  const sitemap = await request.get('/sitemap.xml')
  expect(await sitemap.text()).toMatch(/<urlset/)
  for (const [ruta, titulo] of [['/politica-de-privacidad.html', 'Política de Privacidad'], ['/terminos-y-condiciones.html', 'Términos y Condiciones']]) {
    const r = await request.get(ruta)
    const html = await r.text()
    expect(html).toContain(titulo)
    expect(html).not.toContain('<div id="root">')
  }
})
