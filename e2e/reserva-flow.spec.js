import { test, expect } from '@playwright/test'
import { CONFIG, CUENTAS, prepararPagina } from './soporte'

// Reservas online apagadas: config_reservas_publicas.activo = false simulado
// (la única fuente del interruptor; no hay variable de entorno). /reservar
// muestra "Reservas online · Próximamente" con salida al cotizador y a
// WhatsApp; todos los CTA de reserva muestran la píldora "Próximamente" y
// ninguno queda en un callejón sin salida.
async function mockearPausadas(page) {
  await page.route('**/rest/v1/config_reservas_publicas**', (route) => {
    const fila = { ...CONFIG, activo: false }
    const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? fila : [fila] })
  })
}

test('estado "Reservas online · Próximamente" cuando activo=false', async ({ page }) => {
  const erroresConsola = []
  page.on('pageerror', (e) => erroresConsola.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erroresConsola.push(m.text())
  })
  await mockearPausadas(page)
  await page.goto('/reservar')
  const estado = page.locator('[data-reservas-proximamente]')
  await expect(estado).toContainText('Reservas online · Próximamente', { timeout: 5000 })
  await expect(estado.getByRole('button', { name: 'Pedir cotización' })).toBeVisible()
  await expect(estado.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/542235765482')
  expect(erroresConsola).toEqual([])
})

test('"Pedir cotización" vuelve al Paso 2 de datos del cotizador', async ({ page }) => {
  await mockearPausadas(page)
  await page.goto('/reservar')
  await page.getByRole('button', { name: 'Pedir cotización' }).click()
  await expect(page).toHaveURL(/\/#contacto$/)
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
  await expect(page.getByText('Paso 2 de 3')).toBeVisible()
})

test('activo=false: "Carpas & Sombrillas" con "Próximamente" sigue el cotizador de siempre', async ({ page }) => {
  await mockearPausadas(page)
  await page.goto('/#contacto')
  await page.evaluate(() => document.querySelector('#contacto')?.scrollIntoView())
  const opcion = page.getByRole('button', { name: /Carpas & Sombrillas/ })
  await expect(opcion.locator('[data-proximamente]')).toHaveText('Próximamente')
  await opcion.click()
  await expect(page).not.toHaveURL(/\/reservar/)
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
  await expect(page.getByText('Paso 2 de 3')).toBeVisible()
})

test('activo=false: RESERVÁ del navbar y "Reservá" de Mi Prius con "Próximamente", llevan al estado con salidas', async ({ page }) => {
  await mockearPausadas(page)
  await page.goto('/')
  const reserva = page.locator('header:visible [data-reserva-navbar]')
  await expect(reserva.locator('[data-proximamente]')).toHaveText('Próximamente')
  await reserva.click()
  await expect(page).toHaveURL(/\/reservar$/)
  await expect(page.locator('[data-reservas-proximamente]')).toBeVisible()
  await page.goto('/mi-prius')
  const reservaTopbar = page.locator('header:visible [data-reserva-navbar]')
  await expect(reservaTopbar.locator('[data-proximamente]')).toHaveText('Próximamente')
  await reservaTopbar.click()
  await expect(page.locator('[data-reservas-proximamente]')).toBeVisible()
})

test('activo=false: "Reservar ahora" (pestañas) y "Reservar" (tarjeta del QR) con "Próximamente", sin callejón', async ({ page }) => {
  await prepararPagina(page, { cuenta: { ...CUENTAS.confirmado, unidades_vigentes: [], reservas_web: [] }, flow: null, config: { ...CONFIG, activo: false } })
  await page.goto('/mi-prius/reservas')
  const vacio = page.locator('main [data-vacio]')
  const reservarAhora = vacio.getByRole('link', { name: /Reservar ahora/ })
  await expect(reservarAhora).toHaveAttribute('href', '/reservar')
  await expect(reservarAhora.locator('[data-proximamente]')).toHaveText('Próximamente')
  const reservarQr = page.locator('[data-tarjeta-qr="vacia"]').getByRole('link', { name: /Reservar/ })
  await expect(reservarQr).toHaveAttribute('href', '/reservar')
  await expect(reservarQr.locator('[data-proximamente]')).toHaveText('Próximamente')
  await reservarAhora.click()
  await expect(page.locator('[data-reservas-proximamente]')).toBeVisible()
})

test('activo=true: ningún CTA muestra "Próximamente"', async ({ page }) => {
  await page.route('**/rest/v1/config_reservas_publicas**', (route) => {
    const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? CONFIG : [CONFIG] })
  })
  await page.goto('/')
  await expect(page.locator('header:visible [data-reserva-navbar]')).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.locator('[data-proximamente]')).toHaveCount(0)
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
