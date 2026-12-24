import { test, expect } from '@playwright/test'
import { CUENTAS, UNIDAD, flowGuardado, prepararPagina, unidadDePrueba } from './soporte'

// Simulador de pago con Mercado Pago. Corre SOLO en los proyectos
// `simulado-*` (playwright.config.js), contra un dev server con
// VITE_PAGO_ONLINE_MODO=simulado. Es una maqueta: no cobra, no llama a
// Mercado Pago ni a ninguna Edge Function y no guarda ninguna reserva.

const C20 = unidadDePrueba(20)
// 7 personas: Carpa 19 + Carpa 20, tarifa simulada de $ 45.000 por unidad.
const MONTO = '$ 90.000'

function flowConfirmar() {
  const flow = flowGuardado('confirmar')
  flow.state = { ...flow.state, personas: 7, unidades: { principal: UNIDAD, sugerida: C20 } }
  return flow
}

// Toda request que el simulador NO puede hacer: Edge Functions (crear-reserva,
// lead, etc.), RPC de escritura, Mercado Pago y el challenge de Turnstile.
const LECTURAS = /\/rest\/v1\/rpc\/(disponibilidad_publica|cotizar|mi_cuenta)\b/
function vigilarRed(page) {
  const prohibidas = []
  let activo = false
  page.on('request', (r) => {
    if (!activo) return
    const url = r.url()
    if (/\/functions\/v1\//.test(url) || (/\/rest\/v1\/rpc\//.test(url) && !LECTURAS.test(url)) || /mercadopago|mercadolibre/.test(url)) {
      prohibidas.push(`${r.method()} ${url}`)
    }
    if (/\/rest\/v1\//.test(url) && r.method() !== 'GET' && !LECTURAS.test(url)) prohibidas.push(`${r.method()} ${url}`)
  })
  return { empezar: () => (activo = true), prohibidas }
}

async function sinScrollHorizontal(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
}

async function franja(page) {
  await expect(page.locator('[data-franja-simulacion]')).toHaveText('Modo simulación · No se cobra nada y la reserva no se guarda.')
}

// Confirmar → elegir "Pagar online con Mercado Pago" → "Pagar $ X".
// El lead `form_abandonado` de "Tus datos" (regla de siempre: se dispara al
// entrar a Confirmar con sesión, sea cual sea el método de pago) sale antes
// de elegir el simulador: se espera a que salga y recién ahí se vigila la red.
async function abrirCheckout(page, red, antesDePagar = async () => {}) {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: flowConfirmar(), unidades: [UNIDAD, C20] })
  const lead = page.waitForResponse('**/functions/v1/lead-reserva', { timeout: 30000 })
  await page.goto('/reservar/confirmar')
  await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
  await lead
  const opcion = page.locator('[data-metodo="pago_online"]')
  await expect(opcion).toContainText('Pagar online con Mercado Pago')
  await expect(opcion.locator('[data-chip-simulacion]')).toHaveText(/simulación/i)
  await expect(opcion).toContainText(MONTO)
  red?.empezar()
  await opcion.click()
  // El checkbox se cambia por el aviso de simulación y el botón dice "Pagar".
  await expect(page.locator('[data-aviso-simulacion]')).toHaveText('Esto es una simulación: no se cobra nada y la reserva no se guarda.')
  await expect(page.locator('.rv-condiciones input[type="checkbox"]')).toHaveCount(0)
  await expect(page.locator('[data-pagar-online]')).toHaveText(`Pagar ${MONTO}`)
  await antesDePagar()
  await page.locator('[data-pagar-online]').click()
  await expect(page).toHaveURL(/\/reservar\/pago$/)
}

async function elegirMedioYEscenario(page, { medio = 'credit_card', cuotas = null, escenario }) {
  await page.locator('[data-pago-continuar]').click()
  await expect(page).toHaveURL(/\/reservar\/pago\/medio$/)
  await page.locator(`[data-medio="${medio}"]`).click()
  if (cuotas) await page.getByRole('button', { name: cuotas === 1 ? '1 cuota' : `${cuotas} cuotas` }).click()
  await page.locator('[data-pago-continuar]').click()
  await expect(page).toHaveURL(/\/reservar\/pago\/escenario$/)
  await page.locator(`[data-escenario="${escenario}"]`).click()
  await page.locator('[data-pagar-simulado]').click()
  await expect(page.getByText('Procesando tu pago…')).toBeVisible()
  await expect(page).toHaveURL(/\/reservar\/pago\/resultado$/, { timeout: 8000 })
}

test('aprobado: de Confirmar al Listo simulado, con la franja en todas las pantallas y sin ninguna escritura', async ({ page }, testInfo) => {
  const red = vigilarRed(page)
  const captura = (n) => page.screenshot({ path: `test-results/pago-${n}-${testInfo.project.name}.png`, fullPage: true })
  await abrirCheckout(page, red, async () => {
    await page.mouse.move(0, 0)
    await captura('0-confirmar')
  })

  // 1. Resumen.
  await franja(page)
  await expect(page.locator('[data-pago-concepto]')).toHaveText(/^Reserva 🏠 Carpa 19 \+ 🏠 Carpa 20 · .+ · 7 personas$/)
  await expect(page.locator('[data-pago-monto]')).toHaveText(MONTO)
  await expect(page.getByText('Pagás con Mercado Pago')).toBeVisible()
  await sinScrollHorizontal(page)
  await captura('1-resumen')

  // 2. Medio: crédito con cuotas (solo visual).
  await page.locator('[data-pago-continuar]').click()
  await franja(page)
  await expect(page.locator('[data-pago-continuar]')).toBeDisabled()
  await page.locator('[data-medio="credit_card"]').click()
  await page.getByRole('button', { name: '3 cuotas' }).click()
  await expect(page.locator('.rv-pago-total')).toContainText(MONTO)
  await sinScrollHorizontal(page)
  await captura('2-medio')

  // 3. Escenario: ningún campo de tarjeta, solo los 6 escenarios.
  await page.locator('[data-pago-continuar]').click()
  await franja(page)
  await expect(page.locator('[data-pago-etapa] input')).toHaveCount(0)
  await expect(page.locator('[data-escenario]')).toHaveCount(6)
  await expect(page.locator('[data-escenario="APRO"]')).toContainText('Titular de prueba: APRO')
  await page.locator('[data-escenario="APRO"]').click()
  await sinScrollHorizontal(page)
  await captura('3-escenario')

  // 4. Procesando (2 s).
  await page.locator('[data-pagar-simulado]').click()
  await expect(page.getByText('Procesando tu pago…')).toBeVisible()
  await franja(page)
  await captura('4-procesando')

  // 5. Listo simulado: sin QR ni código, con el badge y el resumen.
  await expect(page).toHaveURL(/\/reservar\/pago\/resultado$/, { timeout: 8000 })
  await franja(page)
  const tarjeta = page.locator('[data-tarjeta-qr="simulacion"]')
  await expect(tarjeta).toContainText('Simulación: acá va el QR de tu reserva')
  await expect(tarjeta.locator('img')).toHaveCount(0)
  await expect(tarjeta.locator('.qr-code')).toHaveCount(0)
  await expect(tarjeta.locator('[data-badge-simulacion]')).toHaveText(/pago aprobado · simulación/i)
  // La card (Listo simulado) y, desde 768px de ancho, la fila de título del shell.
  await expect(page.locator('[data-hoja-reservar]').getByRole('heading', { name: 'Pago aprobado (simulación)' })).toBeVisible()
  if (page.viewportSize().width >= 768 && page.viewportSize().height > 620) {
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Pago aprobado (simulación)')
  }
  const resumen = page.locator('[data-pago-resumen]')
  await expect(resumen).toContainText('🏠 Carpa 19 + 🏠 Carpa 20')
  await expect(resumen).toContainText('7')
  await expect(resumen).toContainText('Tarjeta de crédito')
  await expect(resumen).toContainText('3 cuotas')
  await expect(resumen).toContainText(MONTO)
  await expect(resumen).toContainText(/SIM-/)
  await expect(page.getByRole('link', { name: /Ver en Mi Prius/ })).toHaveCount(0)
  // Nunca las palabras prohibidas en una pantalla del simulador.
  expect(await page.locator('main').innerText()).not.toMatch(/confirmada|garantizada|asegurada/i)
  await sinScrollHorizontal(page)
  await captura('5-aprobado')

  expect(red.prohibidas).toEqual([])

  // "Simular otra reserva" vuelve a /reservar limpio.
  await page.locator('[data-simular-otra-reserva]').click()
  await expect(page).toHaveURL(/\/reservar$/)
  await expect(page.locator('[data-tipo="carpa"]')).toHaveAttribute('aria-checked', 'false')
})

const ESPERADOS = [
  { codigo: 'CONT', resultado: 'pendiente', titulo: 'Tu pago está en revisión', texto: /avisa el resultado en unos minutos/ },
  { codigo: 'OTHE', resultado: 'rechazado', titulo: 'No se pudo completar el pago', texto: /no pudo procesar este pago/ },
  { codigo: 'FUND', resultado: 'rechazado', titulo: 'No se pudo completar el pago', texto: /no tiene saldo disponible/ },
  { codigo: 'SECU', resultado: 'rechazado', titulo: 'No se pudo completar el pago', texto: /código de seguridad/ },
  { codigo: 'CALL', resultado: 'rechazado', titulo: 'No se pudo completar el pago', texto: /El banco necesita autorizar/ },
]

for (const { codigo, resultado, titulo, texto } of ESPERADOS) {
  test(`escenario ${codigo} → ${resultado}`, async ({ page }, testInfo) => {
    const red = vigilarRed(page)
    await abrirCheckout(page, red)
    await elegirMedioYEscenario(page, { medio: 'credit_card', cuotas: 6, escenario: codigo })
    const caja = page.locator(`[data-pago-resultado="${resultado}"]`)
    await expect(caja.getByRole('heading', { name: titulo })).toBeVisible()
    await expect(caja.locator('p')).toHaveText(texto)
    await franja(page)
    expect(await page.locator('main').innerText()).not.toMatch(/confirmada|garantizada|asegurada/i)
    await sinScrollHorizontal(page)
    await page.screenshot({ path: `test-results/pago-6-${codigo}-${testInfo.project.name}.png`, fullPage: true })

    if (resultado === 'rechazado') {
      // "Probar con otro medio": vuelve al medio con todo lo elegido.
      await page.locator('[data-probar-otro-medio]').click()
      await expect(page).toHaveURL(/\/reservar\/pago\/medio$/)
      await expect(page.locator('[data-medio="credit_card"]')).toHaveAttribute('aria-checked', 'true')
      await expect(page.getByRole('button', { name: '6 cuotas' })).toHaveAttribute('aria-pressed', 'true')
      await page.locator('[data-pago-continuar]').click()
      await expect(page.locator(`[data-escenario="${codigo}"]`)).toHaveAttribute('aria-checked', 'true')
    } else {
      await expect(page.locator('[data-simular-otra-vez]')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Volver al inicio' })).toBeVisible()
    }
    expect(red.prohibidas).toEqual([])
  })
}

test('dinero en cuenta: solo aprobado y rechazado general', async ({ page }) => {
  await abrirCheckout(page)
  await page.locator('[data-pago-continuar]').click()
  await page.locator('[data-medio="account_money"]').click()
  await expect(page.locator('.rv-cuotas')).toHaveCount(0)
  await page.locator('[data-pago-continuar]').click()
  await expect(page.locator('[data-escenario]')).toHaveCount(2)
  await expect(page.locator('[data-escenario="APRO"]')).toBeVisible()
  await expect(page.locator('[data-escenario="OTHE"]')).toBeVisible()
})

test('"atrás" del navegador dentro del simulador, sin volver durante el procesando, y recarga', async ({ page }) => {
  await abrirCheckout(page)
  await page.locator('[data-pago-continuar]').click()
  await page.locator('[data-medio="debit_card"]').click()
  await page.locator('[data-pago-continuar]').click()
  await expect(page).toHaveURL(/\/escenario$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/reservar\/pago\/medio$/)
  await expect(page.locator('[data-medio="debit_card"]')).toHaveAttribute('aria-checked', 'true')
  await page.goBack()
  await expect(page).toHaveURL(/\/reservar\/pago$/)
  await page.goForward()
  await page.goForward()
  await expect(page).toHaveURL(/\/escenario$/)

  // Mientras procesa, el "atrás" no hace nada.
  await page.locator('[data-escenario="APRO"]').click()
  await page.locator('[data-pagar-simulado]').click()
  await expect(page.getByText('Procesando tu pago…')).toBeVisible()
  await page.goBack().catch(() => {})
  await expect(page.locator('[data-pago-resultado="aprobado"]')).toBeVisible({ timeout: 8000 })
  await expect(page).toHaveURL(/\/reservar\/pago\/resultado$/)

  // Recargar el checkout sin estado vuelve a Confirmar (el pago vive en memoria).
  await page.reload()
  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  await expect(page.locator('[data-resumen-reserva]')).toContainText('🏠 Carpa 19 + 🏠 Carpa 20')
  const guardado = await page.evaluate(() => JSON.parse(sessionStorage.getItem('prius_reserva_v2')))
  expect(guardado.state).not.toHaveProperty('pago')
  expect(guardado.state.metodoPago).not.toBe('pago_online')
})

test('sin sesión no se puede pagar online', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, flow: flowConfirmar(), unidades: [UNIDAD, C20] })
  await page.goto('/reservar/confirmar')
  await page.locator('[data-metodo="pago_online"]').click()
  await expect(page.locator('[data-pagar-online]')).toBeDisabled()
})
