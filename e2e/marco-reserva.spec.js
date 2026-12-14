import { test, expect } from '@playwright/test'
import { CUENTAS, UNIDAD, flowGuardado, prepararPagina, tocarCelda } from './soporte'

// Fase 6B, Tarea 2 — marco fijo del flujo de reserva: overlay con el mismo
// tamaño en los 6 pasos, cierre (X, Escape, click afuera) con confirmación,
// body lock y fechas / personas desde el header. Todo con config, tarifas,
// disponibilidad, sesión y Edge Functions simuladas (ver soporte.js).

const hoja = (page) => page.locator('[data-panel-reserva]')
const siguiente = (page) => hoja(page).getByRole('button', { name: /^Siguiente/ })

const redondear = (caja) => ({ x: Math.round(caja.x), y: Math.round(caja.y), w: Math.round(caja.width), h: Math.round(caja.height) })

// La hoja, y adentro el marco (data-marco-plano) y la card del cuerpo
// (data-cuerpo-marco, con el mapa o con el contenido libre): uno de cada uno.
async function medir(page) {
  const marco = hoja(page).locator('[data-marco-plano]')
  const cuerpo = hoja(page).locator('[data-cuerpo-marco]')
  await expect(marco).toHaveCount(1)
  await expect(cuerpo).toHaveCount(1)
  return {
    hoja: redondear(await hoja(page).boundingBox()),
    marco: redondear(await marco.boundingBox()),
    cuerpo: redondear(await cuerpo.boundingBox()),
  }
}

async function abrirDesdeCotizador(page) {
  await page.goto('/#contacto')
  await page.evaluate(() => document.querySelector('#contacto')?.scrollIntoView())
  await page.getByRole('button', { name: /Carpas & Sombrillas/ }).click()
  await expect(hoja(page)).toBeVisible()
}

test('el marco mide exactamente lo mismo en los 6 pasos', async ({ page }, testInfo) => {
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  await prepararPagina(page, { cuenta: CUENTAS.confirmado })
  await page.route('**/functions/v1/crear-reserva-publica', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, codigo: 'PRIUS-A3X9K2', total: 45000 }),
    }),
  )
  const captura = (n) => page.screenshot({ path: `test-results/marco-${testInfo.project.name}-paso${n}.png` })

  await abrirDesdeCotizador(page)
  const medidas = []

  await expect(page.getByText('Paso 2 de 6')).toBeVisible()
  medidas.push(await medir(page))
  await captura(2)
  await page.locator('.rdp-reservas button.rdp-day_button:not([disabled])').nth(5).click()
  await siguiente(page).click()

  await expect(page.getByText('Paso 3 de 6')).toBeVisible()
  medidas.push(await medir(page))
  await tocarCelda(page, 'carpa-19')
  await expect(page.locator('[data-pie-marco]')).toContainText('Carpa 19')
  await captura(3)
  await siguiente(page).click()

  await expect(page.getByText('Paso 4 de 6')).toBeVisible()
  await expect(page.getByText('Hola, Mariana')).toBeVisible()
  medidas.push(await medir(page))
  await captura(4)
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()

  await expect(page.getByText('Paso 5 de 6')).toBeVisible()
  medidas.push(await medir(page))
  await captura(5)
  await page.locator('input[type="checkbox"]').check()
  await page.getByRole('button', { name: /Confirmar Reserva/i }).click()

  await expect(page.getByText('PRIUS-A3X9K2')).toBeVisible({ timeout: 20000 })
  medidas.push(await medir(page))
  await captura(6)

  for (const m of medidas) expect(m).toEqual(medidas[0])

  const vp = page.viewportSize()
  if (vp.width >= 768) {
    // 90vw × 88dvh con máximo 1440 × 920.
    expect(medidas[0].hoja.w).toBe(Math.round(Math.min(vp.width * 0.9, 1440)))
    expect(medidas[0].hoja.h).toBe(Math.round(Math.min(vp.height * 0.88, 920)))
  } else {
    expect(medidas[0].hoja).toEqual({ x: 0, y: 0, w: vp.width, h: vp.height })
  }

  // En el Paso 6 se cierra sin preguntar y el cotizador vuelve a su Paso 1.
  await page.getByRole('button', { name: 'Listo' }).click()
  await expect(hoja(page)).toHaveCount(0)
  await expect(page.getByText('¿Qué servicio te interesa cotizar?')).toBeVisible()
  expect(errores).toEqual([])
})

test('cerrar: sin datos cierra directo; con datos pide confirmación', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  await abrirDesdeCotizador(page)

  // Recién abierto, sin fechas: Escape cierra sin preguntar.
  await page.keyboard.press('Escape')
  await expect(hoja(page)).toHaveCount(0)

  await page.getByRole('button', { name: /Carpas & Sombrillas/ }).click()
  await page.locator('.rdp-reservas button.rdp-day_button:not([disabled])').nth(5).click()

  // Con fechas elegidas: la X pregunta; "Seguir reservando" no pierde nada.
  await page.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.getByText('¿Salir de la reserva?')).toBeVisible()
  await page.getByRole('button', { name: 'Seguir reservando' }).click()
  await expect(page.getByText('¿Salir de la reserva?')).toHaveCount(0)
  await expect(page.getByText('Paso 2 de 6')).toBeVisible()

  // Escape también pregunta, y un segundo Escape cancela la pregunta.
  await page.keyboard.press('Escape')
  await expect(page.getByText('¿Salir de la reserva?')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('¿Salir de la reserva?')).toHaveCount(0)
  await expect(hoja(page)).toBeVisible()

  // Click afuera (solo hay "afuera" en desktop) → pregunta → Salir.
  if (page.viewportSize().width >= 768) {
    await page.mouse.click(10, 10)
  } else {
    await page.getByRole('button', { name: 'Cerrar' }).click()
  }
  await expect(page.getByText('¿Salir de la reserva?')).toBeVisible()
  await page.getByRole('button', { name: 'Salir', exact: true }).click()
  await expect(hoja(page)).toHaveCount(0)
  await expect(page.getByText('¿Qué servicio te interesa cotizar?')).toBeVisible()
})

test('body lock: la página de fondo no scrollea con el overlay abierto', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  await abrirDesdeCotizador(page)
  const antes = await page.evaluate(() => window.scrollY)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')

  await page.mouse.move(20, 400)
  await page.mouse.wheel(0, 1500)
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => window.scrollY)).toBe(antes)

  await page.keyboard.press('Escape')
  await expect(hoja(page)).toHaveCount(0)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden')
  expect(await page.evaluate(() => window.scrollY)).toBe(antes)
})

test('fechas desde el header: flechas por día y la selección se conserva si sigue libre', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, paso: 3 })
  // El día siguiente al guardado, la carpa 19 está ocupada.
  const desdeGuardado = flowGuardado(3).state.fechas.desde
  await page.route('**/rest/v1/rpc/disponibilidad_publica', async (route) => {
    const { p_desde } = route.request().postDataJSON()
    const ocupada = p_desde > desdeGuardado
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ ...UNIDAD, bloqueada: ocupada }]) })
  })
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 3 de 6')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('[data-pie-marco]')).toContainText('Carpa 19')

  const selector = page.locator('[data-selector-fechas]')
  const etiquetaAntes = await selector.innerText()
  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await expect(selector).not.toHaveText(etiquetaAntes)
  await expect(page.getByText('Lo que elegiste no está libre en las fechas nuevas', { exact: false })).toBeVisible()
  await expect(page.locator('[data-pie-marco]')).toContainText('Elegí tu lugar en el plano')

  // Vuelve al día original: libre otra vez, se puede elegir.
  await page.getByRole('button', { name: 'Día anterior' }).click()
  await expect(selector).toHaveText(etiquetaAntes)
})

test('fechas desde el Paso 4 vuelven al plano conservando la selección libre', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, paso: 4 })
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 4 de 6')).toBeVisible({ timeout: 10000 })

  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await expect(page.getByText('Paso 3 de 6')).toBeVisible()
  await expect(page.locator('[data-pie-marco]')).toContainText('Carpa 19')
  await expect(siguiente(page)).toBeEnabled()
})

test('desde el Paso 5 las fechas y las personas quedan fijas', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, paso: 5 })
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 5 de 6')).toBeVisible({ timeout: 10000 })
  await expect(page.getByRole('button', { name: 'Día siguiente' })).toHaveCount(0)
  await expect(page.locator('[data-selector-fechas] button[aria-haspopup]')).toBeDisabled()
  await expect(page.getByRole('button', { name: /personas\. Cambiar/ })).toBeDisabled()
})

test('personas desde el header: vecina, y grupo grande sale a consulta', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, paso: 3 })
  // La vecina se calcula en el cliente: buscar_unidad_vecina es solo para
  // el personal del CRM (401 desde la web).
  const vecinas = []
  page.on('request', (r) => r.url().includes('buscar_unidad_vecina') && vecinas.push(r.url()))
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 3 de 6')).toBeVisible({ timeout: 10000 })

  const pill = page.getByRole('button', { name: /personas\. Cambiar/ })
  await pill.click()
  // 4 → 8 personas: con capacidad 6 hacen falta dos unidades.
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Una persona más' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText('No hay otra unidad libre para esas fechas.')).toBeVisible()
  expect(vecinas).toEqual([])
  await expect(siguiente(page)).toBeDisabled()

  // Muchas personas: grupo grande → se cierra el overlay y queda el form de
  // consulta del cotizador con el contexto.
  await pill.click()
  for (let i = 0; i < 30; i++) await page.getByRole('button', { name: 'Una persona más' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(hoja(page)).toHaveCount(0)
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
})

// Tarea 3 — plano "vista clientes" en vivo (PlanoClaro + CeldaClara).
test('plano en vivo: 4 estados, chips, refrescar y el primer toque acerca', async ({ page }, testInfo) => {
  test.setTimeout(60000)
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  const unidad = (numero, extra = {}) => ({
    ...UNIDAD,
    unidad_id: `11111111-1111-4111-8111-${String(numero).padStart(12, '0')}`,
    numero,
    orden: numero,
    ...extra,
  })
  const C20 = unidad(20)
  let tomada = false
  let lecturas = 0
  await prepararPagina(page, { cuenta: null, paso: 3, flow: { ...flowGuardado(3), state: { ...flowGuardado(3).state, personas: 8, unidades: { principal: null, sugerida: null } } } })
  await page.route('**/rest/v1/rpc/disponibilidad_publica', (route) => {
    lecturas++
    const lista = [
      { ...UNIDAD, bloqueada: tomada },
      C20,
      unidad(21, { bloqueada: true }),
      unidad(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 }),
    ]
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lista) })
  })
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 3 de 6')).toBeVisible({ timeout: 10000 })
  const cuerpo = page.locator('[data-panel-reserva] [data-cuerpo-marco]')
  const celda = (id) => cuerpo.locator(`[data-celda="${id}"]`)
  await expect(celda('carpa-19')).toHaveAttribute('data-estado', 'libre')

  // Mobile: el primer toque sobre una casilla chica acerca y no elige.
  if (page.viewportSize().width < 768) {
    await celda('carpa-19').click()
    await expect(page.getByText('Tocá de nuevo para elegir')).toBeVisible()
    await expect(celda('carpa-19')).toHaveAttribute('data-estado', 'libre')
  }

  // 8 personas: hacen falta dos carpas → la vecina queda sugerida.
  await tocarCelda(page, 'carpa-19')
  await expect(celda('carpa-19')).toHaveAttribute('data-estado', 'elegida')
  await expect(celda('carpa-20')).toHaveAttribute('data-estado', 'sugerida')
  await expect(celda('carpa-21')).toHaveAttribute('data-estado', 'ocupada')
  await expect(celda('sombrilla-1')).toHaveAttribute('data-estado', 'libre')
  await expect(page.locator('[data-pie-marco]')).toContainText('Carpa 19 + Carpa 20')
  // Leyenda en el slot del marco: dentro de la card del cuerpo, en la misma
  // fila que "Pasillo A · B · C", a su derecha, sin pisarlo ni salirse.
  const leyenda = cuerpo.locator('[data-leyenda-plano]')
  await expect(leyenda).toContainText('Tu elección')
  const rotulo = await cuerpo.getByText('Pasillo A · B · C').boundingBox()
  const bLeyenda = await leyenda.boundingBox()
  const bCuerpo = await cuerpo.boundingBox()
  expect(bLeyenda.x).toBeGreaterThanOrEqual(rotulo.x + rotulo.width)
  expect(bLeyenda.x + bLeyenda.width).toBeLessThanOrEqual(bCuerpo.x + bCuerpo.width)
  expect(bLeyenda.y).toBeLessThan(rotulo.y + rotulo.height)
  expect(bLeyenda.y + bLeyenda.height).toBeGreaterThan(rotulo.y)
  expect(await cuerpo.getByText('Pasillo A · B · C').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.screenshot({ path: `test-results/plano-${testInfo.project.name}-estados.png` })

  // Chips: "Sombrillas" atenúa las carpas (sin click) y resalta las sombrillas.
  await page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' }).getByRole('button', { name: 'Sombrillas' }).click()
  await expect(celda('carpa-21')).toHaveClass(/opacity-(20|30)/)
  await expect(celda('sombrilla-1')).toHaveClass(/ring-2/)
  await page.screenshot({ path: `test-results/plano-${testInfo.project.name}-chip-sombrillas.png` })
  await page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' }).getByRole('button', { name: 'Todo' }).click()

  // Refrescar: otra persona tomó la carpa 19 → se suelta con aviso.
  tomada = true
  const antes = lecturas
  await page.getByRole('button', { name: 'Actualizar disponibilidad' }).click()
  await expect.poll(() => lecturas).toBeGreaterThan(antes)
  await expect(page.getByText('Alguien reservó esa unidad recién.')).toBeVisible()
  await expect(celda('carpa-19')).toHaveAttribute('data-estado', 'ocupada')
  await expect(page.locator('[data-pie-marco]')).toContainText('Elegí tu lugar en el plano')
  await page.screenshot({ path: `test-results/plano-${testInfo.project.name}-tomada.png` })
  expect(errores).toEqual([])
})

// Bug del preview: con 7 personas, elegir una carpa llamaba a
// buscar_unidad_vecina (401 para la web): la vecina no aparecía y "Siguiente"
// quedaba deshabilitado sin aviso. Ahora la vecina sale del cliente.
test('grupo de 7: aparece la vecina y "Siguiente" se habilita, sin llamar a buscar_unidad_vecina', async ({ page }) => {
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  const rpc = []
  page.on('request', (r) => r.url().includes('buscar_unidad_vecina') && rpc.push(r.url()))
  const C20 = { ...UNIDAD, unidad_id: '11111111-1111-4111-8111-000000000020', numero: 20, orden: 20 }
  await prepararPagina(page, {
    cuenta: null,
    paso: 3,
    unidades: [UNIDAD, C20],
    flow: { ...flowGuardado(3), state: { ...flowGuardado(3).state, personas: 7, unidades: { principal: null, sugerida: null } } },
  })
  await page.goto('/?reserva=continuar')
  await expect(page.getByText('Paso 3 de 6')).toBeVisible({ timeout: 10000 })
  await tocarCelda(page, 'carpa-19')
  const cuerpo = page.locator('[data-panel-reserva] [data-cuerpo-marco]')
  await expect(cuerpo.locator('[data-celda="carpa-20"]')).toHaveAttribute('data-estado', 'sugerida')
  await expect(siguiente(page)).toBeEnabled()
  expect(rpc).toEqual([])
  expect(errores).toEqual([])
})
