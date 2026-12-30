import { test, expect } from '@playwright/test'
import { CUENTAS, LOCAL_PANTALLA, LOCALES, prepararPagina } from './soporte'

// /mi-prius en el celular (12/2026): es a donde lleva el QR de las carpas y
// entra todo en una pantalla, sin scroll a lo alto ni a lo ancho, en cualquier
// celular. Los altos chicos son los visibles con las barras del navegador
// (un iPhone SE en Safari muestra 553px). Corre una vez y recorre los tamaños.

const VERTICALES = [[320, 454], [320, 568], [344, 720], [360, 560], [360, 640], [375, 553], [375, 667], [390, 664], [390, 844], [412, 732], [430, 739], [430, 932]]
const APAISADOS = [[568, 320], [667, 331], [844, 340], [932, 370]]
const ORDEN = ['laboyita', 'mercadoplaya', '/mi-prius/unidad', '/mi-prius/reservas', '/mi-prius/actividades', '/mi-prius/hoy']

test.skip(() => test.info().project.name !== 'desktop-1440', 'Recorre los tamaños de celular desde un solo proyecto')

const medir = (page) =>
  page.evaluate(() => {
    const d = document.documentElement
    const centro = document.querySelector('.mp-centro')
    window.scrollTo(0, 500)
    const caja = (el) => el.getBoundingClientRect().toJSON()
    return {
      scrollY: window.scrollY,
      alto: d.scrollHeight - window.innerHeight,
      ancho: d.scrollWidth - window.innerWidth,
      centro: centro.scrollHeight - centro.clientHeight,
      vh: window.innerHeight,
      vw: window.innerWidth,
      hero: caja(document.querySelector('.hero-account')),
      h1: caja(document.querySelector('.hero-account h1')),
      tarjetas: [...document.querySelectorAll('.mp-tarjeta')].map((t) => ({
        id: t.dataset.tarjetaLocal ?? t.dataset.tarjetaPersonal,
        ...caja(t),
        // Nada del texto se sale de su tarjeta.
        seSale: [...t.querySelectorAll('h3, p, em, .card-icon, .logo-local')].some((e) => {
          const r = e.getBoundingClientRect()
          const c = t.getBoundingClientRect()
          return r.width > 0 && (r.right > c.right + 1 || r.bottom > c.bottom + 1 || r.top < c.top - 1)
        }),
      })),
    }
  })

async function entraTodo(page, donde) {
  // El reparto se asienta cuando cargan las fuentes y los logos.
  await expect.poll(async () => (await medir(page)).centro, { message: `${donde}: scroll interno` }).toBeLessThanOrEqual(0)
  const m = await medir(page)
  expect(m.scrollY, `${donde}: la página se movió`).toBe(0)
  expect(m.alto, `${donde}: scroll vertical`).toBeLessThanOrEqual(0)
  expect(m.ancho, `${donde}: scroll horizontal`).toBeLessThanOrEqual(0)
  expect(m.tarjetas.map((t) => t.id)).toEqual(ORDEN)
  if (m.h1.height) expect(m.h1.bottom, `${donde}: título cortado`).toBeLessThanOrEqual(m.hero.bottom)
  for (const t of m.tarjetas) {
    expect(t.top, `${donde}: ${t.id} arriba`).toBeGreaterThanOrEqual(m.hero.bottom)
    expect(t.bottom, `${donde}: ${t.id} abajo`).toBeLessThanOrEqual(m.vh)
    expect(t.right, `${donde}: ${t.id} derecha`).toBeLessThanOrEqual(m.vw)
    expect(t.height, `${donde}: ${t.id} se puede tocar`).toBeGreaterThanOrEqual(44)
    expect(t.seSale, `${donde}: ${t.id} con texto afuera`).toBe(false)
  }
  return m
}

const CASOS = {
  'sin sesión': { cuenta: null, espera: '[data-centro-sin-sesion]' },
  confirmado: { cuenta: CUENTAS.confirmado, espera: 'a[data-tarjeta-personal]' },
  pendiente: { cuenta: CUENTAS.pendiente, espera: '[data-aviso-pendiente]' },
  ninguno: { cuenta: CUENTAS.ninguno, espera: '[data-abrir-completar]' },
}

for (const [caso, { cuenta, espera }] of Object.entries(CASOS)) {
  test(`${caso}: entra todo en una pantalla, sin scroll`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 664 })
    await prepararPagina(page, { cuenta, flow: null, pedidos: { locales: [LOCAL_PANTALLA, LOCALES[1]] } })
    await page.goto('/mi-prius?origen=qr')
    await page.locator(espera).first().waitFor()
    for (const [width, height] of [...VERTICALES, ...APAISADOS]) {
      await page.setViewportSize({ width, height })
      const m = await entraTodo(page, `${caso} ${width}x${height}`)
      if (width < 500) {
        // Los dos locales a lo ancho y lo personal en 2x2.
        const [cafe, mercado, a, b, c, d] = m.tarjetas
        expect(mercado.top).toBeGreaterThan(cafe.top)
        expect(a.top).toBe(b.top)
        expect(c.top).toBe(d.top)
        expect(c.top).toBeGreaterThan(a.top)
      }
      if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${caso.replace(/\W/g, '')}-${width}x${height}.png` })
    }
    testInfo.annotations.push({ type: 'tamaños', description: String(VERTICALES.length + APAISADOS.length) })
  })
}

test('cuenta nueva: el form se abre en lugar de las tarjetas, scrollea por dentro y se vuelve', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 })
  await prepararPagina(page, { cuenta: CUENTAS.ninguno, flow: null })
  await page.goto('/mi-prius')
  const boton = page.locator('[data-abrir-completar]')
  await expect(page.locator('[data-completar-mi-prius] form')).toBeHidden()
  await boton.click()
  await expect(page.locator('[data-completar-mi-prius] form')).toBeVisible()
  await expect(page.locator('.mp-tarjetas')).toBeHidden()
  // El form con sus estilos (salía sin ellos: vivían solo en reservar.css).
  const telefono = page.locator('[data-completar-mi-prius] input[type="tel"]')
  expect((await telefono.boundingBox()).height).toBe(44)
  expect((await telefono.boundingBox()).width).toBeGreaterThan(280)
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/form-arriba.png` })
  const guardar = page.locator('[data-completar-mi-prius]').getByRole('button', { name: /Guardar|Continuar/ })
  await guardar.scrollIntoViewIfNeeded()
  await expect(guardar).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/form.png` })
  await boton.click()
  await expect(page.locator('.mp-tarjetas')).toBeVisible()
})

test('tocar La Boyita abre la carta, que sí scrollea; tablet y desktop siguen como estaban', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await prepararPagina(page, { cuenta: null, flow: null, pedidos: { locales: [LOCAL_PANTALLA, LOCALES[1]] } })
  await page.goto('/mi-prius')
  // Mercado Playa: "Próximamente", sin link.
  await expect(page.locator('[data-tarjeta-local="mercadoplaya"]')).toHaveAttribute('aria-disabled', 'true')
  await page.locator('[data-tarjeta-local="laboyita"]').click()
  await expect(page).toHaveURL(/\/mi-prius\/pedir\/laboyita$/)
  await expect(page.getByRole('heading', { level: 1, name: 'La Boyita Café' })).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe('hidden')

  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/mi-prius')
  await expect(page.locator('.hero-account p')).toBeVisible()
  await expect(page.locator('.account-footer')).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe('hidden')
})

test('con la señal lenta o caída, La Boyita se puede tocar y nunca dice "Próximamente"', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await prepararPagina(page, { cuenta: null, flow: null, pedidos: { locales: [LOCAL_PANTALLA, LOCALES[1]] } })
  let soltar
  const espera = new Promise((r) => { soltar = r })
  await page.route('**/rest/v1/locales**', async (route) => {
    await espera
    await route.fallback()
  })
  await page.goto('/mi-prius?origen=qr')
  const boyita = page.locator('a[data-tarjeta-local="laboyita"]')
  await expect(boyita).toContainText('Ver la carta')
  await expect(page.locator('[data-tarjeta-local="mercadoplaya"]')).toContainText('Próximamente')
  soltar()
  await expect(boyita).toContainText('Abierto')

  await page.evaluate(() => window.localStorage.clear())
  await page.route('**/rest/v1/locales**', (route) => route.abort())
  await page.reload()
  await expect(boyita).toContainText('Ver la carta')
  await entraTodo(page, 'sin señal')
})

for (const [width, height] of [[360, 560], [390, 664], [430, 932]]) {
  test(`${width}x${height}: las secciones usan el mismo header y hero que la entrada, sin RESERVÁ, y sí scrollean`, async ({ page }) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null, pedidos: { locales: [LOCAL_PANTALLA, LOCALES[1]] } })
    const arriba = () =>
      page.evaluate(() => {
        const caja = (sel) => {
          const { x, y, width, height } = [...document.querySelectorAll(sel)].find((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').getBoundingClientRect()
          return [x, y, width, height].map(Math.round)
        }
        return { header: caja('header[data-navbar].md\\:hidden'), hero: caja('.hero-account'), h1: caja('.hero-account h1'), logo: caja('header[data-navbar].md\\:hidden img') }
      })
    await page.setViewportSize({ width, height })
    await page.goto('/mi-prius')
    await page.locator('a[data-tarjeta-personal]').first().waitFor()
    await page.waitForTimeout(700) // el logo del header anima su alto
    const entrada = await arriba()
    expect(entrada.header[3]).toBe(64)
    for (const seccion of ['hoy', 'unidad', 'reservas', 'pedidos', 'actividades']) {
      await page.goto(`/mi-prius/${seccion}`)
      await expect(page.locator('.dashboard-heading h2')).toBeVisible()
      await page.waitForTimeout(700)
      expect(await arriba(), `${seccion} ${width}x${height}`).toEqual(entrada)
      await expect(page.locator('[data-reserva-navbar]')).toHaveCount(0)
      const m = await page.evaluate(() => {
        const d = document.documentElement
        return { ancho: d.scrollWidth - window.innerWidth, overflow: getComputedStyle(d).overflowY }
      })
      expect(m.ancho).toBeLessThanOrEqual(0)
      expect(m.overflow).not.toBe('hidden')
      if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/s-${seccion}-${width}x${height}.png` })
    }
  })
}
