import { test, expect } from '@playwright/test'
import { LOCALES, prepararPagina } from './soporte'

// Landing (12/2026): la sección "Eventos con sello Prius" pasa a ser Mercado
// Playa. Locales simulados (Mercado Playa inactivo, como en la base).

const FUDO = 'https://menu.fu.do/mercadoplaya/qr-menu'
const seccion = (page) => page.locator('[data-seccion-mercado]')

test('sección Mercado Playa: textos, carta en Fu.do (inactivo), Instagram y sin precios', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: null, flow: null })
  await page.goto('/#mercado-playa')
  const s = seccion(page)
  await expect(s).toBeInViewport({ ratio: 0.2 })
  await expect(s.getByRole('heading', { level: 2, name: 'Mercado Playa' })).toBeVisible()
  await expect(s).toContainText('Nuevo en Prius')
  await expect(s).toContainText('Cocinas a la vista')
  await expect(s).toContainText('Playa Grande · Balneario 7')
  await expect(s).toContainText('Un espacio de Prius Playa Grande')
  await expect(s.locator('[data-logo-mercado="texto"]')).toHaveText('Mercado Playa.')
  // "Ver la carta" y los tres "Ver carta": Fu.do en otra pestaña.
  const cartas = s.locator('[data-ver-carta]')
  await expect(cartas).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(cartas.nth(i)).toHaveAttribute('href', FUDO)
    await expect(cartas.nth(i)).toHaveAttribute('target', '_blank')
    await expect(cartas.nth(i)).toHaveAttribute('rel', /noopener/)
  }
  const ig = s.getByRole('link', { name: /Seguilos en Instagram/ })
  await expect(ig).toHaveAttribute('href', 'https://www.instagram.com/mercado.playa/')
  await expect(ig).toHaveAttribute('target', '_blank')
  await expect(s.locator('[data-tarjeta-mercado]')).toHaveCount(3)
  await expect(s.locator('[data-tarjeta-mercado]')).toContainText(['Rabas, croquetas y papas bravas', 'De carne, pollo o atún', 'Bebidas frías para la carpa'])
  await expect(s).not.toContainText('$')
  await expect(s.locator('[data-firma-socios]')).toHaveCount(0)
  await s.scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  await s.screenshot({ path: `test-results/mercado-playa-${testInfo.project.name}.png` })
})

test('Mercado Playa activo: "Ver la carta" lleva al pedido de Mi Prius', async ({ page }) => {
  const activo = [LOCALES[0], { ...LOCALES[1], activo: true, whatsapp: '5492230000000' }]
  await prepararPagina(page, { cuenta: null, flow: null, pedidos: { locales: activo } })
  await page.goto('/#mercado-playa')
  const principal = seccion(page).locator('[data-ver-carta]').first()
  await expect(principal).toHaveAttribute('href', '/mi-prius/pedir/mercadoplaya')
  await expect(principal).not.toHaveAttribute('target', '_blank')
})

test('anclas: #eventos (viejo) y #mercado-playa llegan a la sección; navbar, hero y footer apuntan ahí', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: null })
  await page.goto('/#eventos')
  await expect(seccion(page)).toBeInViewport({ ratio: 0.2 })
  await page.goto('/')
  await expect(page.locator('footer').getByRole('link', { name: 'Mercado Playa' })).toHaveAttribute('href', '#mercado-playa')
  // El botón del hero (mobile y desktop) baja a la sección.
  await page.getByRole('button', { name: /MERCADO PLAYA/ }).first().click()
  await expect(seccion(page)).toBeInViewport({ ratio: 0.2 })
})

test('no quedan "Salón de eventos", "El salón" ni "Eventos con sello Prius" fuera del cotizador', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: null })
  await page.goto('/')
  const fuera = page.locator('body').filter({ has: page.locator('#root') })
  for (const texto of [/sal[oó]n de eventos/i, /\bel sal[oó]n\b\.?$/i, /eventos con sello prius/i, /sal[oó]n privado climatizado/i, /eventos corporativos & sociales/i]) {
    const visibles = await page.getByText(texto).evaluateAll((els) =>
      els.filter((el) => el.offsetParent !== null && !el.closest('#contacto')).map((el) => el.textContent.trim()),
    )
    expect(visibles, `visible: ${texto}`).toEqual([])
  }
  await expect(fuera).toBeVisible()
})

for (const ancho of [360, 390, 768, 1024, 1440, 2560]) {
  test(`sin scroll horizontal a ${ancho}px`, async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop-1440', 'el barrido de anchos corre una vez')
    await prepararPagina(page, { cuenta: null, flow: null })
    await page.setViewportSize({ width: ancho, height: 900 })
    await page.goto('/#mercado-playa')
    await page.waitForTimeout(400)
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(desborde).toBeLessThanOrEqual(0)
    const caja = await seccion(page).boundingBox()
    expect(caja.width).toBeLessThanOrEqual(ancho)
  })
}
