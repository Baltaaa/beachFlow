import { test, expect } from '@playwright/test'
import {
  CLAVE_FLOW,
  CLAVE_FLOW_V1,
  CONFIG,
  CUENTAS,
  flowGuardado,
  flowGuardadoV1,
  mensajeDeConsulta,
  prepararPagina,
  tocarCelda,
  UNIDAD,
  unidadDePrueba,
} from './soporte'

// /reservar en 3 pasos (12/2026): Fechas → Lugar → Confirmar → Listo, con el
// shell de Mi Prius. Config, tarifas, disponibilidad, sesión y Edge
// Functions simuladas (soporte.js); nunca se crea una reserva real.

const cta = (page) => page.locator('[data-ver-lugares]')
const diasLibres = (page) => page.locator('.rv-calendario button.rdp-day_button:not([disabled])')

// En Fechas, la capacidad de cada tipo sale de disponibilidad_publica.
const UNIDADES_FECHAS = [UNIDAD, unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]

async function irAFechas(page, opciones = {}) {
  await prepararPagina(page, { cuenta: null, flow: null, unidades: UNIDADES_FECHAS, ...opciones })
  await page.goto('/reservar')
  await expect(page.locator('[data-paso-fechas]')).toBeVisible({ timeout: 10000 })
}

test.describe('Paso 1 — Fechas', () => {
  test('día: calendario, flechas, carpa con precio y capacidad, y sigue a Lugar', async ({ page }, testInfo) => {
    const errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    await irAFechas(page)

    // Fila de título (la misma de Lugar y Confirmar), stepper y el header de
    // toda la web (Navbar). En mobile no hay header ni fila de título: el
    // stepper compacto dice "1 de 3 · Fechas".
    const ancho = page.viewportSize().width
    if (ancho >= 768) await expect(page.getByRole('heading', { level: 1 })).toContainText('Elegí tus fechas')
    else await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
    await expect(page.locator('.topbar')).toHaveCount(0)
    await expect(page.locator('[data-navbar]:visible')).toHaveCount(ancho >= 768 ? 1 : 0)
    if (ancho >= 768) await expect(page.locator('[data-stepper-reserva] [aria-current="step"]')).toContainText('Fechas')
    else await expect(page.locator('.rv-stepper-compacto')).toContainText('1 de 3')

    await expect(cta(page)).toBeDisabled()
    await diasLibres(page).nth(3).click()
    const resumen = page.locator('[data-resumen-fechas]')
    await expect(resumen).toContainText('1 día')
    const antes = await resumen.innerText()
    await page.getByRole('button', { name: 'Día siguiente' }).click()
    await expect(resumen).not.toHaveText(antes)
    await page.getByRole('button', { name: 'Día anterior' }).click()
    await expect(resumen).toHaveText(antes)

    // Capacidad de unidades.capacidad y el precio de cotizar.
    const carpa = page.locator('[data-tipo="carpa"]')
    await expect(carpa).toContainText('Carpa · hasta 6 personas')
    // Los emojis de unidad del CRM (unidadIcono), no los íconos de lucide.
    await expect(carpa.locator('.card-icon')).toHaveText('🏠')
    await expect(page.locator('[data-tipo="sombrilla"] .card-icon')).toHaveText('🏖️')
    await expect(page.locator('[data-paso-fechas] svg.lucide-tent, [data-paso-fechas] svg.lucide-umbrella')).toHaveCount(0)
    await expect(carpa).toContainText('$ 45.000')
    await expect(page.locator('[data-tipo="sombrilla"]')).toContainText('Sombrilla · hasta 4 personas')
    await expect(cta(page)).toBeDisabled()
    await carpa.click()
    await expect(cta(page)).toBeEnabled()
    await page.screenshot({ path: `test-results/reservar-fechas-${testInfo.project.name}.png`, fullPage: true })

    await cta(page).click()
    await expect(page).toHaveURL(/\/reservar\/lugar$/)
    await expect(page.locator('[data-paso-lugar]')).toBeVisible()
    expect(errores).toEqual([])
  })

  test('período: dos clics, mínimo 2 días y resumen', async ({ page }) => {
    await irAFechas(page)
    await page.getByRole('button', { name: 'Período' }).click()
    await diasLibres(page).nth(2).click()
    await expect(page.locator('[data-resumen-fechas]')).toHaveText('Elegí el último día')
    await expect(cta(page)).toBeDisabled()
    await diasLibres(page).nth(3).click()
    await expect(page.locator('[data-resumen-fechas]')).toContainText('· 2 días')
    await page.locator('[data-tipo="sombrilla"]').click()
    await expect(cta(page)).toBeEnabled()
  })

  test('validaciones: días pasados deshabilitados y un solo tipo de alquiler sin segmented', async ({ page }) => {
    await irAFechas(page, { config: { ...CONFIG, tipos_alquiler_web: ['dia'] } })
    await expect(page.getByRole('group', { name: 'Día o período' })).toHaveCount(0)
    // Ayer (si está en el mes visible) no se puede elegir.
    const ayer = new Date(Date.now() - 86400000)
    if (ayer.getMonth() === new Date().getMonth()) {
      await expect(page.locator(`.rv-calendario [data-day="${ayer.toISOString().slice(0, 10)}"] button`)).toBeDisabled()
    }
    // Hay días deshabilitados (pasados o fuera de la anticipación máxima).
    await expect(page.locator('.rv-calendario button.rdp-day_button[disabled]').first()).toBeAttached()
  })

  test('sin tarifa: la card queda deshabilitada; sin ninguna, ofrece la consulta', async ({ page }) => {
    await irAFechas(page, { tarifa: ({ p_tipo_unidad }) => (p_tipo_unidad === 'carpa' ? 45000 : null) })
    await diasLibres(page).nth(3).click()
    await expect(page.locator('[data-tipo="sombrilla"]')).toContainText('Sin tarifa online')
    await expect(page.locator('[data-tipo="sombrilla"]')).toBeDisabled()
    await expect(page.locator('[data-tipo="carpa"]')).toBeEnabled()
  })

  test('sin tarifa para nada: aviso y "Consultanos" lleva al form de consulta', async ({ page }) => {
    await irAFechas(page, { tarifa: () => null })
    await diasLibres(page).nth(3).click()
    await expect(page.getByText('Todavía no hay reservas online para esas fechas.')).toBeVisible()
    await page.getByRole('button', { name: 'Consultanos', exact: true }).click()
    await expect(page).toHaveURL(/\/#contacto$/)
    await expect(await mensajeDeConsulta(page)).toHaveValue(/No encontré disponibilidad online/)
  })

  test('grupo grande: la card lo avisa y ofrece la consulta', async ({ page }) => {
    await irAFechas(page)
    for (let i = 0; i < 12; i++) await page.getByRole('button', { name: 'Una persona más' }).click()
    await expect(page.locator('[data-grupo-grande="carpa"]')).toContainText('más de 2 carpas')
    await expect(page.locator('[data-tipo="carpa"]')).toBeDisabled()
    await page.locator('[data-grupo-grande="carpa"]').getByRole('button', { name: 'Consultanos' }).click()
    await expect(await mensajeDeConsulta(page)).toHaveValue(/grupo grande.*Personas: 13/)
  })

  test('reservas online apagadas: "Próximamente" y la consulta de siempre', async ({ page }) => {
    const errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    await prepararPagina(page, { cuenta: null, flow: null, config: { ...CONFIG, activo: false } })
    await page.goto('/reservar')
    await expect(page.getByText('Reservas online · Próximamente')).toBeVisible()
    await expect(page.locator('[data-stepper-reserva]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Pedir cotización' }).click()
    await expect(page.locator('input[name="nombre"]')).toBeVisible()
    expect(errores).toEqual([])
  })
})

test.describe('Navegación', () => {
  test('guardas: sin fechas vuelve a /reservar; sin unidad, Confirmar vuelve a Lugar; Listo sin reserva va a Mi Prius', async ({ page }) => {
    await prepararPagina(page, { cuenta: null, flow: null })
    await page.goto('/reservar/confirmar')
    await expect(page).toHaveURL(/\/reservar$/)
    await page.goto('/reservar/lugar')
    await expect(page).toHaveURL(/\/reservar$/)

    const sinUnidad = flowGuardado('lugar')
    sinUnidad.state.unidades = { principal: null, sugerida: null }
    await prepararPagina(page, { cuenta: null, flow: sinUnidad })
    await page.goto('/reservar/confirmar')
    await expect(page).toHaveURL(/\/reservar\/lugar$/)

    await page.goto('/reservar/listo')
    await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
  })

  test('"atrás" del navegador vuelve un paso y el stepper vuelve a los hechos', async ({ page }) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null })
    await page.goto('/reservar')
    await diasLibres(page).nth(3).click()
    await page.locator('[data-tipo="carpa"]').click()
    await cta(page).click()
    await expect(page).toHaveURL(/\/reservar\/lugar$/)
    await tocarCelda(page, 'carpa-19')
    await page.locator('[data-continuar-lugar]').click()
    await expect(page).toHaveURL(/\/reservar\/confirmar$/)

    await page.goBack()
    await expect(page).toHaveURL(/\/reservar\/lugar$/)
    await expect(page.locator('[data-celda="carpa-19"]')).toHaveAttribute('data-estado', 'elegida')
    await page.goBack()
    await expect(page).toHaveURL(/\/reservar$/)
    await expect(page.locator('[data-tipo="carpa"]')).toHaveAttribute('aria-checked', 'true')

    // Los pasos siguientes no se pueden tocar; los hechos sí.
    await expect(page.locator('[data-stepper-reserva] a')).toHaveCount(0)
    await page.goForward()
    await page.goForward()
    await expect(page).toHaveURL(/\/reservar\/confirmar$/)
    if (page.viewportSize().width >= 768) {
      await page.locator('[data-stepper-reserva]').getByRole('link', { name: /Fechas/ }).click()
      await expect(page).toHaveURL(/\/reservar$/)
    } else {
      // Mobile: la flecha del stepper compacto vuelve un paso.
      await page.locator('.rv-stepper-compacto .rv-volver').click()
      await expect(page).toHaveURL(/\/reservar\/lugar$/)
    }
  })

  test('entradas: RESERVÁ del navbar (no está en Mi Prius) y "Carpas & Sombrillas" del cotizador', async ({ page }) => {
    await prepararPagina(page, { cuenta: null, flow: null })
    await page.goto('/')
    await page.locator('header:visible [data-reserva-navbar]').click()
    await expect(page).toHaveURL(/\/reservar$/)

    await page.goto('/mi-prius')
    await expect(page.locator('[data-centro-mi-prius]')).toBeVisible()
    await expect(page.locator('[data-reserva-navbar]')).toHaveCount(0)

    await page.goto('/#contacto')
    await page.evaluate(() => document.querySelector('#contacto')?.scrollIntoView())
    await page.getByRole('button', { name: /Carpas & Sombrillas/ }).click()
    await expect(page).toHaveURL(/\/reservar$/)
    await expect(page.locator('[data-panel-reserva]')).toHaveCount(0)
  })
})

test.describe('Login y persistencia', () => {
  test('Google vuelve a /reservar/confirmar?reserva=continuar con el flow v2 guardado', async ({ page }) => {
    await prepararPagina(page, { cuenta: null, paso: 'confirmar' })
    let autorizar = null
    await page.route('**/auth/v1/authorize**', (route) => {
      autorizar = new URL(route.request().url())
      return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>google</p>' })
    })
    await page.goto('/reservar/confirmar')
    const esperado = new URL('/reservar/confirmar?reserva=continuar', page.url()).href
    await page.getByRole('button', { name: /Continuar con Google/i }).click()
    await expect.poll(() => autorizar?.searchParams.get('redirect_to')).toBe(esperado)
    const guardado = await page.evaluate((c) => JSON.parse(sessionStorage.getItem(c)), CLAVE_FLOW)
    expect(guardado.v).toBe(2)
    expect(guardado.state.paso).toBe('confirmar')
    expect(guardado.state.unidades.principal.numero).toBe(19)
  })

  test('vuelta con ?reserva=continuar: flow restaurado y URL limpia', async ({ page }) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, paso: 'confirmar' })
    await page.goto('/reservar/confirmar?reserva=continuar')
    await expect(page.locator('[data-resumen-reserva]')).toContainText('Carpa 19')
    await expect(page.getByText('Hola, Mariana')).toBeVisible()
    await expect.poll(() => new URL(page.url()).search).toBe('')
  })

  test('migración v1 → v2 y redirección desde /?reserva=continuar', async ({ page }) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: flowGuardadoV1(5), claveFlow: CLAVE_FLOW_V1 })
    await page.goto('/?reserva=continuar')
    await expect(page).toHaveURL(/\/reservar\/confirmar$/, { timeout: 10000 })
    await expect(page.locator('[data-resumen-reserva]')).toContainText('Carpa 19')
    const claves = await page.evaluate(
      ([v1, v2]) => ({ v1: sessionStorage.getItem(v1), v2: JSON.parse(sessionStorage.getItem(v2)) }),
      [CLAVE_FLOW_V1, CLAVE_FLOW],
    )
    expect(claves.v1).toBeNull()
    expect(claves.v2.v).toBe(2)
    expect(claves.v2.state.tipo).toBe('carpa')
  })
})

test.describe('Listo', () => {
  test('confirmar → Listo con el pase y "Ver en Mi Prius"', async ({ page }, testInfo) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, paso: 'confirmar' })
    await page.route('**/functions/v1/crear-reserva-publica', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, codigo: 'PRIUS-A3X9K2', total: 45000 }) }),
    )
    await page.goto('/reservar/confirmar')
    await expect(page.locator('[data-confirmar-reserva]')).toBeDisabled()
    await page.locator('.rv-condiciones input[type="checkbox"]').check()
    await expect(page.locator('[data-confirmar-reserva]')).toBeEnabled()
    await page.screenshot({ path: `test-results/reservar-confirmar-${testInfo.project.name}.png`, fullPage: true })
    await page.locator('[data-confirmar-reserva]').click()

    await expect(page).toHaveURL(/\/reservar\/listo$/, { timeout: 20000 })
    await expect(page.locator('[data-codigo-creado]')).toHaveText('PRIUS-A3X9K2')
    await expect(page.locator('[data-tarjeta-qr="reserva"] .qr-code')).toHaveText('PRIUS-A3X9K2')
    await expect(page.locator('[data-tarjeta-qr="reserva"] img')).toBeVisible()
    await expect(page.locator('[data-tarjeta-qr="reserva"]')).toContainText('Mostrá este QR en recepción.')
    await expect(page.locator('[data-badge-reserva]').first()).toContainText('Preconfirmada')
    // Nunca queda nada guardado de una reserva ya creada.
    expect(await page.evaluate((c) => sessionStorage.getItem(c), CLAVE_FLOW)).toBeNull()
    await page.screenshot({ path: `test-results/reservar-listo-${testInfo.project.name}.png`, fullPage: true })

    await page.locator('[data-ver-en-cuenta]').click()
    await expect(page).toHaveURL(/\/mi-prius\/reservas\/PRIUS-A3X9K2$/)
  })

  test('Listo recargado sin estado va a /mi-prius/reservas', async ({ page }) => {
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null })
    await page.goto('/reservar/listo')
    await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
  })
})

// Sin VITE_PAGO_ONLINE_MODO (como en producción) el simulador de pago no
// existe: ni la opción, ni el chip, ni /reservar/pago.
test('sin VITE_PAGO_ONLINE_MODO no hay pago online', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, paso: 'confirmar' })
  await page.goto('/reservar/confirmar')
  await expect(page.locator('[data-metodo="efectivo"]')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('[data-metodo="pago_online"]')).toHaveCount(0)
  await expect(page.locator('[data-chip-simulacion]')).toHaveCount(0)
  await expect(page.getByText(/Pagar online/)).toHaveCount(0)
  await page.goto('/reservar/pago')
  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  await expect(page.locator('[data-franja-simulacion]')).toHaveCount(0)
})
