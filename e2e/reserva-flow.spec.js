import { test, expect } from '@playwright/test'
import { CONFIG } from './soporte'

// Reservas pausadas: config_reservas_publicas.activo = false simulado (la
// base real ya está en true). "Carpas & Sombrillas" del cotizador lleva a
// /reservar, que muestra el estado de pausadas sin romper ni quedar colgado.
async function mockearPausadas(page) {
  await page.route('**/rest/v1/config_reservas_publicas**', (route) => {
    const fila = { ...CONFIG, activo: false }
    const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? fila : [fila] })
  })
}

async function abrirDesdeCotizador(page) {
  await page.goto('/#contacto')
  await page.evaluate(() => document.querySelector('#contacto')?.scrollIntoView())
  await page.getByRole('button', { name: /Carpas & Sombrillas/ }).click()
  await expect(page).toHaveURL(/\/reservar$/)
}

test('estado "reservas pausadas" cuando activo=false', async ({ page }) => {
  const erroresConsola = []
  page.on('pageerror', (e) => erroresConsola.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erroresConsola.push(m.text())
  })
  await mockearPausadas(page)
  await abrirDesdeCotizador(page)
  await expect(page.getByText('Reservas online pausadas')).toBeVisible({ timeout: 5000 })
  await expect(page.getByRole('button', { name: 'Dejar mi consulta' })).toBeVisible()
  expect(erroresConsola).toEqual([])
})

test('"Dejar mi consulta" vuelve al Paso 2 de datos del cotizador', async ({ page }) => {
  await mockearPausadas(page)
  await abrirDesdeCotizador(page)
  await page.getByRole('button', { name: 'Dejar mi consulta' }).click()
  await expect(page).toHaveURL(/\/#contacto$/)
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
  await expect(page.getByText('Paso 2 de 3')).toBeVisible()
})

// /r/:codigo — ambos casos son lecturas sin efectos secundarios.
// Ojo con el alcance: la página SÍ pide config_reservas_publicas al montar
// (necesita hora_corte_noshow, ver ReservaPublica.jsx) pase lo que pase con
// el código. Lo que no tiene que pasar nunca es consultar la reserva con un
// código que ni siquiera respeta el formato.
test('código con formato inválido no consulta la reserva', async ({ page }) => {
  const consultas = []
  page.on('request', (r) => {
    if (r.url().includes('consultar-reserva')) consultas.push(r.url())
  })
  await page.goto('/r/no-es-un-codigo-valido')
  await expect(page.getByText('No encontramos esa reserva.')).toBeVisible()
  await page.waitForTimeout(1500)
  expect(consultas).toEqual([])
})

test('código con formato válido pero inexistente muestra "no encontramos"', async ({ page }) => {
  await page.goto('/r/PRIUS-A3X9K2')
  await expect(page.getByText('No encontramos esa reserva.')).toBeVisible({ timeout: 8000 })
})
