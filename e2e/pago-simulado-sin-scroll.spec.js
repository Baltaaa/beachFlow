import { test, expect } from '@playwright/test'
import { CUENTAS, PANTALLAS, PANTALLAS_PISO, UNIDAD, flowGuardado, prepararPagina, unidadDePrueba, verificarSinScroll } from './soporte'

// Simulador de pago sin scroll: cada pantalla entra entera en toda la matriz
// (proyecto simulado-1440, con VITE_PAGO_ONLINE_MODO=simulado). Mismas
// verificaciones que reservar-sin-scroll.spec.js.

const C20 = unidadDePrueba(20)

for (const [ancho, alto] of [...PANTALLAS, ...PANTALLAS_PISO]) {
  const tam = `${ancho}x${alto}`
  const piso = alto < 360

  test(`simulador sin scroll · ${tam}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'simulado-1440', 'la matriz corre una vez')
    await page.setViewportSize({ width: ancho, height: alto })
    const flow = flowGuardado('confirmar')
    flow.state = { ...flow.state, personas: 7, unidades: { principal: UNIDAD, sugerida: C20 } }
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow, unidades: [UNIDAD, C20] })
    await page.goto('/reservar/confirmar')
    await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
    await page.locator('[data-metodo="pago_online"]').click()
    const interno = []
    const verificar = async (pantalla, boton) => {
      await page.mouse.move(0, 0)
      const r = await verificarSinScroll(page, boton, { piso })
      if (r.length) interno.push(`${pantalla}: ${r.join(', ')}`)
      if ([1288, 360].includes(ancho) && [693, 640].includes(alto)) {
        await page.screenshot({ path: `test-results/sin-scroll-pago-${pantalla}-${tam}.png` })
      }
    }

    await verificar('0-confirmar', page.locator('[data-pagar-online]'))
    await page.locator('[data-pagar-online]').click()
    await verificar('1-resumen', page.locator('[data-pago-continuar]'))
    await page.locator('[data-pago-continuar]').click()
    await page.locator('[data-medio="credit_card"]').click()
    await verificar('2-medio', page.locator('[data-pago-continuar]'))
    await page.locator('[data-pago-continuar]').click()
    await page.locator('[data-escenario="FUND"]').click()
    await verificar('3-escenario', page.locator('[data-pagar-simulado]'))
    await page.locator('[data-pagar-simulado]').click()
    await expect(page.locator('[data-pago-resultado="rechazado"]')).toBeVisible({ timeout: 8000 })
    await verificar('4-rechazado', page.locator('[data-probar-otro-medio]'))
    await page.locator('[data-probar-otro-medio]').click()
    await page.locator('[data-pago-continuar]').click()
    await page.locator('[data-escenario="APRO"]').click()
    await page.locator('[data-pagar-simulado]').click()
    await expect(page.locator('[data-pago-resultado="aprobado"]')).toBeVisible({ timeout: 8000 })
    await verificar('5-aprobado', page.locator('[data-simular-otra-reserva]'))

    console.log(`[sin-scroll] ${tam} simulador interno=${interno.join(' | ') || '-'}`)
  })
}
