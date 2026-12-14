import { test, expect } from '@playwright/test'
import { tocarCelda } from './soporte'

// Recorrido anónimo de /reservar con la disponibilidad REAL y config/tarifas
// simuladas del lado del cliente (activo forzado, cotizar = 45000). Nunca
// llama a crear-reserva-publica: sin sesión, Confirmar pide Google.
async function mockearConfigYTarifas(page) {
  await page.route('**/rest/v1/config_reservas_publicas**', async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    const mocked = Array.isArray(body) ? body.map((r) => ({ ...r, activo: true })) : { ...body, activo: true }
    await route.fulfill({ response: res, json: mocked })
  })
  await page.route('**/rest/v1/rpc/cotizar', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '45000' }))
}

test('Fechas → Lugar → Confirmar sin errores (disponibilidad real, tarifas simuladas)', async ({ page }) => {
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text())
  })
  await mockearConfigYTarifas(page)

  await page.goto('/reservar')
  await page.locator('.rv-calendario button.rdp-day_button:not([disabled])').nth(5).click()
  await page.locator('[data-tipo="carpa"]').click()
  await page.locator('[data-ver-lugares]').click()

  await expect(page).toHaveURL(/\/reservar\/lugar$/)
  const libre = page.locator('[data-cuerpo-marco] [data-celda][data-estado="libre"]').first()
  await expect(libre).toBeVisible({ timeout: 10000 })
  await tocarCelda(page, libre)
  await page.locator('[data-continuar-lugar]').click()

  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  // Sin sesión: solo el login, ningún campo de datos, sin poder confirmar.
  await expect(page.getByRole('button', { name: /Continuar con Google/i })).toBeVisible()
  await expect(page.locator('[data-tus-datos] input')).toHaveCount(0)
  await expect(page.locator('[data-confirmar-reserva]')).toBeDisabled()

  expect(errores).toEqual([])
})
