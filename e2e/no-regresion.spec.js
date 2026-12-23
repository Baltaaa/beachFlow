import { test, expect } from '@playwright/test'
import { CONFIG } from './soporte'

// Un reintento solo acá: es la única comparación pixel a pixel de la suite y
// los tres proyectos corren en paralelo contra el mismo dev server, así que
// una imagen lazy que llega tarde la hacía fallar sin que hubiera regresión.
test.describe.configure({ retries: 1 })

// No-regresión (Fase 4B, regla 4 de branding): la landing fuera del
// cotizador tiene que verse idéntica a como estaba antes de esta fase, en
// los tres tamaños obligatorios. No interactúa con el cotizador.
test('landing completa sin regresión visual', async ({ page }) => {
  // Config simulada con reservas ACTIVAS: la captura no depende de la base
  // (con activo=false, RESERVÁ muestra la píldora "Próximamente"; ese caso lo
  // cubre reserva-flow.spec.js).
  await page.route('**/rest/v1/config_reservas_publicas**', (route) => {
    const fila = { ...CONFIG, activo: true }
    const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? fila : [fila] })
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')

  // Scroll completo para disparar animaciones por IntersectionObserver y
  // lazy-loading antes de la captura full-page (si no, quedan secciones en
  // blanco — ver design/no-regresion/antes/).
  const height = await page.evaluate(() => document.body.scrollHeight)
  for (let y = 0; y < height; y += 400) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y)
    await page.waitForTimeout(100)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  // Esperar a que terminen de bajar las imágenes lazy: con los tres
  // proyectos corriendo en paralelo contra el mismo dev server, 300 ms no
  // alcanzaban y la captura salía con secciones a medio cargar.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)

  await expect(page).toHaveScreenshot('landing-completa.png', { fullPage: true, maxDiffPixelRatio: 0.01 })
})

// Eventos salió del sitio (12/2026, lo reemplazó Mercado Playa): ni en el
// texto visible ni en el <head> (meta, JSON-LD) de la landing y de Mi Prius.
for (const ruta of ['/', '/mi-prius']) {
  test(`sin "evento", "Salón de Eventos" ni "Salón de Día" en ${ruta}`, async ({ page }) => {
    await page.goto(ruta)
    await page.waitForLoadState('networkidle')
    const { texto, cabeza } = await page.evaluate(() => ({ texto: document.body.innerText, cabeza: document.head.innerHTML }))
    for (const prohibido of [/evento/i, /sal[oó]n de eventos/i, /sal[oó]n de d[ií]a/i]) {
      expect(texto, `texto visible: ${prohibido}`).not.toMatch(prohibido)
      expect(cabeza, `<head>: ${prohibido}`).not.toMatch(prohibido)
    }
  })
}
