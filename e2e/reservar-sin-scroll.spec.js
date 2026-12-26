import { test, expect } from '@playwright/test'
import { CUENTAS, PANTALLAS, PANTALLAS_PISO, UNIDAD, flowGuardado, prepararPagina, unidadDePrueba, verificarSinScroll } from './soporte'

// /reservar sin scroll (12/2026): en toda la matriz de pantallas, ningún paso
// scrollea la página, el botón principal se ve entero y se toca sin mover
// nada, y no hay texto por debajo de 11px. Corre una vez (desktop-1440) y
// cambia el tamaño en cada test. El simulador de pago se verifica en
// pago-simulado-sin-scroll.spec.js (necesita VITE_PAGO_ONLINE_MODO=simulado).

const UNIDADES = [UNIDAD, unidadDePrueba(20), unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]

// Lo que scrollea por dentro, por tamaño y paso: se imprime para el reporte.
function anotar(testInfo, tam, paso, interno) {
  if (interno.length) testInfo.annotations.push({ type: 'scroll-interno', description: `${tam} ${paso}: ${interno.join(', ')}` })
  console.log(`[sin-scroll] ${tam} ${paso} interno=${interno.join(',') || '-'}`)
}

async function irAFechas(page, { elegir = true } = {}) {
  await prepararPagina(page, { cuenta: null, flow: null, unidades: UNIDADES })
  await page.goto('/reservar')
  // En el piso la card scrollea por dentro: alcanza con verificar el layout.
  if (!elegir) return
  await page.locator('.rv-calendario button.rdp-day_button:not([disabled])').nth(3).click()
  await page.locator('[data-tipo="carpa"]').click()
  await expect(page.locator('[data-ver-lugares]')).toBeEnabled()
}

function flowCon(paso, state = {}) {
  const flow = flowGuardado(paso)
  flow.state = { ...flow.state, ...state }
  return flow
}

for (const [ancho, alto] of [...PANTALLAS, ...PANTALLAS_PISO]) {
  const tam = `${ancho}x${alto}`
  const piso = alto < 360

  test.describe(tam, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop-1440', 'la matriz corre una vez')
      await page.setViewportSize({ width: ancho, height: alto })
    })

    test('Fechas', async ({ page }, testInfo) => {
      await irAFechas(page, { elegir: !piso })
      // El calendario siempre con 6 semanas: el alto no salta entre meses.
      await expect(page.locator('.rv-calendario .rdp-week')).toHaveCount(6)
      anotar(testInfo, tam, 'fechas', await verificarSinScroll(page, page.locator('[data-ver-lugares]'), { piso }))
      if ([1288, 360].includes(ancho) && [693, 640].includes(alto)) {
        await page.screenshot({ path: `test-results/sin-scroll-1-fechas-${tam}.png` })
      }
      if (!piso) {
        // Por encima del piso, Fechas entra entera: la card no scrollea por dentro.
        expect(await page.locator('.rv-fechas').evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
      }
    })

    test('Lugar', async ({ page }, testInfo) => {
      await prepararPagina(page, { cuenta: null, flow: flowCon('lugar', { unidades: { principal: null, sugerida: null } }), unidades: UNIDADES })
      await page.goto('/reservar/lugar')
      // En pantallas bajas el plano entra entero y las casillas quedan
      // chicas (se acerca con zoom, como en el CRM): se elige con "Elegí por mí".
      await expect(page.locator('[data-cuerpo-marco] [data-celda="carpa-19"]')).toBeAttached({ timeout: 10000 })
      await page.locator('[data-elegi-por-mi]').click()
      await expect(page.locator('[data-continuar-lugar]')).toBeEnabled()
      anotar(testInfo, tam, 'lugar', await verificarSinScroll(page, page.locator('[data-continuar-lugar]'), { piso }))
      if ([1288, 360].includes(ancho) && [693, 640].includes(alto)) {
        await page.screenshot({ path: `test-results/sin-scroll-2-lugar-${tam}.png` })
      }
    })

    test('Confirmar (cliente reconocido)', async ({ page }, testInfo) => {
      await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: flowCon('confirmar', { personas: 7, unidades: { principal: UNIDAD, sugerida: UNIDADES[1] } }), unidades: UNIDADES })
      await page.goto('/reservar/confirmar')
      await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
      await page.locator('.rv-condiciones input[type="checkbox"]').check()
      await page.mouse.move(0, 0)
      anotar(testInfo, tam, 'confirmar', await verificarSinScroll(page, page.locator('[data-confirmar-reserva]'), { piso }))
      if ([1288, 360].includes(ancho) && [693, 640].includes(alto)) {
        await page.screenshot({ path: `test-results/sin-scroll-3-confirmar-${tam}.png` })
      }
    })

    test('Confirmar (formulario de datos abierto)', async ({ page }, testInfo) => {
      await prepararPagina(page, { cuenta: CUENTAS.ninguno, flow: flowCon('confirmar'), unidades: UNIDADES })
      await page.goto('/reservar/confirmar')
      await expect(page.locator('[data-tus-datos] input[type="text"]').first()).toHaveValue('Lucas', { timeout: 10000 })
      anotar(testInfo, tam, 'confirmar-ninguno', await verificarSinScroll(page, page.locator('[data-confirmar-reserva]'), { piso }))
    })

    test('Listo', async ({ page }, testInfo) => {
      await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: flowCon('confirmar'), unidades: UNIDADES })
      await page.route('**/functions/v1/crear-reserva-publica', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, codigo: 'PRIUS-A3X9K2', total: 45000 }) }),
      )
      await page.goto('/reservar/confirmar')
      await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
      await page.locator('.rv-condiciones input[type="checkbox"]').check()
      await page.locator('[data-confirmar-reserva]').click()
      await expect(page.locator('[data-codigo-creado]')).toBeVisible({ timeout: 20000 })
      await expect(page.locator('[data-tarjeta-qr="reserva"] img')).toBeVisible()
      anotar(testInfo, tam, 'listo', await verificarSinScroll(page, page.locator('[data-ver-en-cuenta]'), { piso }))
      if ([1288, 360].includes(ancho) && [693, 640].includes(alto)) {
        await page.screenshot({ path: `test-results/sin-scroll-4-listo-${tam}.png` })
      }
    })
  })
}
