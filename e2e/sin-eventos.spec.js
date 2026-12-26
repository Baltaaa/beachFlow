import { test, expect } from '@playwright/test'
import { CONFIG, prepararPagina } from './soporte'

// Salida de "eventos" (12/2026): lo reemplazó Mercado Playa. Servicios tiene
// la pestaña "Gastronomía" con Mercado Playa y La Boyita en lugar del salón,
// y el cotizador ya no ofrece "Eventos" (el payload a n8n no cambió).

const SIN_EVENTOS = /evento|sal[oó]n de d[ií]a|sal[oó]n de eventos|nocturno/i

test('Servicios → "Gastronomía": Mercado Playa y La Boyita en lugar del salón, sin eventos', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: null })
  await page.goto('/')
  // El rótulo de la tarjeta (la imagen tiene el degradé encima).
  const tarjeta = page.locator('#servicios h4:visible', { hasText: /^Gastronomía$/ })
  await expect(tarjeta).toHaveCount(1)
  await tarjeta.scrollIntoViewIfNeeded()
  await tarjeta.click()

  const modal = page.locator('.fixed.inset-0:visible').filter({ has: page.getByRole('button', { name: 'Siguiente' }) })
  await expect(modal).toBeVisible()
  const titulo = modal.locator('h3')
  const total = await modal.getByRole('button', { name: /Ir a la foto/ }).count()
  const titulos = []
  const fichas = []
  for (let i = 0; i < 12; i++) {
    const t = (await titulo.textContent()).trim()
    if (titulos.includes(t)) break
    titulos.push(t)
    fichas.push((await modal.innerText()).trim())
    if (t === 'Mercado Playa') {
      await expect(modal.locator('[data-link-ficha="#mercado-playa"]')).toBeVisible()
      await expect(modal).toContainText('Cocinas a la vista. Venís, pedís y te vas.')
    }
    if (t === 'La Boyita Café') {
      await expect(modal.locator('[data-tile-galeria="laboyita"]')).toBeVisible()
      await expect(modal.locator('[data-link-ficha="/mi-prius"]')).toBeVisible()
      await expect(modal).toContainText('Café de especialidad, desayunos y algo rico al paso, a metros de tu carpa.')
    }
    await modal.getByRole('button', { name: 'Siguiente' }).click()
  }
  expect(titulos).toContain('Mercado Playa')
  expect(titulos).toContain('La Boyita Café')
  if (total) expect(titulos).toHaveLength(total)
  for (const f of fichas) expect(f).not.toMatch(SIN_EVENTOS)

  // "Conocé Mercado Playa" cierra la galería y baja a la sección.
  while ((await titulo.textContent()).trim() !== 'Mercado Playa') await modal.getByRole('button', { name: 'Siguiente' }).click()
  await modal.locator('[data-link-ficha="#mercado-playa"]').click()
  await expect(modal).toHaveCount(0)
  await expect(page.locator('[data-seccion-mercado]')).toBeInViewport({ ratio: 0.2 })
})

test('cotizador: sin "Eventos"; las otras opciones siguen igual', async ({ page }) => {
  // Reservas apagadas: "Carpas & Sombrillas" sigue en el cotizador (no navega).
  await prepararPagina(page, { cuenta: null, flow: null, config: { ...CONFIG, activo: false } })
  await page.goto('/#contacto')
  const opciones = page.locator('#contacto').getByRole('button', { name: /Carpas & Sombrillas|Cabinas & Lockers|Otra Consulta|Eventos/i })
  await expect(opciones).toHaveCount(3)
  await expect(page.locator('#contacto').getByRole('button', { name: /Eventos/i })).toHaveCount(0)
  await expect(page.locator('#contacto')).not.toContainText(/casamiento|corporativo/i)
  // El payload a n8n no cambió: "Otra consulta" sigue llegando al Paso 2 de siempre.
  await page.locator('#contacto').getByRole('button', { name: /Otra Consulta/ }).click()
  await expect(page.locator('#contacto input[name="nombre"]')).toBeVisible()
})
