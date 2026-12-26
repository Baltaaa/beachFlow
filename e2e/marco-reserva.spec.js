import { test, expect } from '@playwright/test'
import { CUENTAS, UNIDAD, flowGuardado, mensajeDeConsulta, prepararPagina, simularRealtime, tocarCelda, unidadDePrueba } from './soporte'

// Paso 2 de /reservar — el plano de priusApp (MarcoPlanoClaro + PlanoClaro +
// CeldaClara) ahora vive en la página, a todo el alto debajo de la topbar y
// el stepper (antes era la ventana de 6 pasos). Ocupación en vivo, fechas y
// personas desde el header, vecina calculada en el cliente y "Elegí por mí".
// Todo simulado (soporte.js).

const marco = (page) => page.locator('[data-paso-lugar] [data-marco-plano]')
const cuerpo = (page) => page.locator('[data-paso-lugar] [data-cuerpo-marco]')
const celda = (page, id) => cuerpo(page).locator(`[data-celda="${id}"]`)
const continuar = (page) => page.locator('[data-continuar-lugar]')
const pie = (page) => page.locator('[data-resumen-seleccion]')
const elegiPorMi = (page) => page.getByRole('button', { name: 'Elegí por mí' })

function flowLugar(state = {}) {
  const flow = flowGuardado('lugar')
  flow.state = { ...flow.state, unidades: { principal: null, sugerida: null }, ...state }
  return flow
}

async function irALugar(page, { flow = flowLugar(), unidades = [UNIDAD], cuenta = null } = {}) {
  await prepararPagina(page, { cuenta, flow, unidades })
  await page.goto('/reservar/lugar')
  await expect(marco(page)).toBeVisible({ timeout: 10000 })
}

test('el marco ocupa todo el alto debajo del header y el stepper (mobile: sin header)', async ({ page }, testInfo) => {
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  await irALugar(page)
  await expect(celda(page, 'carpa-19')).toBeVisible()
  const vp = page.viewportSize()
  const lugar = await page.locator('[data-paso-lugar]').boundingBox()
  // Llega hasta abajo (12px de aire) y la página no scrollea.
  expect(Math.round(lugar.y + lugar.height)).toBeGreaterThanOrEqual(vp.height - 14)
  expect(Math.round(lugar.y + lugar.height)).toBeLessThanOrEqual(vp.height)
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true)
  if (vp.width < 768) {
    await expect(page.locator('[data-navbar]:visible')).toHaveCount(0)
    await expect(page.locator('.rv-stepper-compacto')).toContainText('2 de 3')
    await expect(page.locator('.rv-stepper-compacto')).toContainText('Elegí tu lugar')
  } else {
    await expect(page.locator('[data-navbar]:visible')).toHaveCount(1)
    await expect(page.locator('[data-stepper-reserva] [aria-current="step"]')).toContainText('Lugar')
  }
  // Es una página, no una ventana: sin X, sin overlay, sin body lock.
  await expect(page.getByRole('button', { name: 'Cerrar' })).toHaveCount(0)
  await expect(page.locator('[data-panel-reserva]')).toHaveCount(0)
  await page.screenshot({ path: `test-results/reservar-lugar-${testInfo.project.name}.png` })
  expect(errores).toEqual([])
})

test('los chips arrancan en "Todo" y la vecina sugerida se distingue de una libre (grupo de 7)', async ({ page }, testInfo) => {
  const lista = [UNIDAD, unidadDePrueba(20), unidadDePrueba(21), unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]
  await irALugar(page, { flow: flowLugar({ personas: 7, tipo: 'carpa' }), unidades: lista })
  const chips = page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' })
  await expect(chips.getByRole('button', { name: 'Todo' })).toHaveAttribute('aria-pressed', 'true')
  await tocarCelda(page, 'carpa-19')
  await expect(celda(page, 'carpa-20')).toHaveAttribute('data-estado', 'sugerida')
  await expect(celda(page, 'carpa-21')).toHaveAttribute('data-estado', 'libre')
  // Sin el aro de "resaltada" sobre todas las carpas, la sugerida no se ve
  // igual que una libre.
  await expect(celda(page, 'carpa-21')).not.toHaveClass(/ring-2/)
  const estilo = (id) => celda(page, id).evaluate((el) => {
    const c = getComputedStyle(el)
    return `${c.borderColor}|${c.boxShadow}|${c.backgroundColor}`
  })
  expect(await estilo('carpa-20')).not.toEqual(await estilo('carpa-21'))
  await cuerpo(page).screenshot({ path: `test-results/reservar-sugerida-${testInfo.project.name}.png` })
})

test('pie mobile: unidades y precio en dos líneas, botones enteros', async ({ page }, testInfo) => {
  test.skip(page.viewportSize().width >= 768, 'solo mobile')
  await irALugar(page, { flow: flowLugar({ personas: 7 }), unidades: [unidadDePrueba(102), unidadDePrueba(103)] })
  await tocarCelda(page, 'carpa-102')
  const resumen = page.locator('[data-resumen-seleccion]')
  await expect(resumen.locator('.rv-pie-unidades')).toHaveText('🏠 Carpa 102 + 🏠 Carpa 103')
  await expect(resumen.locator('.rv-pie-unidades')).toBeVisible()
  await expect(resumen.locator('.rv-pie-extra')).toBeHidden()
  await expect(resumen.locator('.rv-pie-precio-corto')).toHaveText('$ 90.000 · efectivo')
  await expect(resumen.locator('.rv-pie-precio-corto')).toBeVisible()
  const cortado = (loc) => loc.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
  // El texto entero entra en su caja (con ellipsis, scrollWidth no lo
  // delata: se compara el ancho del texto con el de la caja) y no llega al
  // botón.
  const sobra = await page.evaluate(() => {
    const texto = (sel) => {
      const rango = document.createRange()
      rango.selectNodeContents(document.querySelector(sel))
      return rango.getBoundingClientRect()
    }
    const caja = document.querySelector('.rv-pie-resumen strong').getBoundingClientRect()
    const unidades = texto('.rv-pie-unidades')
    const precio = texto('.rv-pie-precio-corto')
    const boton = document.querySelector('[data-elegi-por-mi]').getBoundingClientRect()
    return { unidades: caja.right - unidades.right, precio: caja.right - precio.right, boton: boton.left - Math.max(unidades.right, precio.right) }
  })
  expect(sobra.unidades).toBeGreaterThanOrEqual(-0.5)
  expect(sobra.precio).toBeGreaterThanOrEqual(-0.5)
  expect(sobra.boton).toBeGreaterThan(0)
  for (const boton of [page.locator('[data-elegi-por-mi]'), page.locator('[data-continuar-lugar]')]) {
    await expect(boton).toBeInViewport({ ratio: 1 })
    expect(await cortado(boton)).toBe(false)
  }
  await page.screenshot({ path: `test-results/reservar-pie-${testInfo.project.name}.png` })
})

test('fechas desde el header: flechas por día y la selección se conserva si sigue libre', async ({ page }) => {
  const flow = flowGuardado('lugar')
  const desdeGuardado = flow.state.fechas.desde
  await prepararPagina(page, { cuenta: null, flow })
  // El día siguiente al guardado, la carpa 19 está ocupada.
  await page.route('**/rest/v1/rpc/disponibilidad_publica', async (route) => {
    const { p_desde } = route.request().postDataJSON()
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ ...UNIDAD, bloqueada: p_desde > desdeGuardado }]) })
  })
  await page.goto('/reservar/lugar')
  await expect(pie(page)).toContainText('Carpa 19')

  const selector = page.locator('[data-selector-fechas]')
  const etiquetaAntes = await selector.innerText()
  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await expect(selector).not.toHaveText(etiquetaAntes)
  await expect(page.getByText('Lo que elegiste no está libre en las fechas nuevas', { exact: false })).toBeVisible()
  await expect(pie(page)).toContainText('Elegí tu lugar en el plano')
  await page.getByRole('button', { name: 'Día anterior' }).click()
  await expect(selector).toHaveText(etiquetaAntes)
})

test('grupo de 7: la vecina sale del cliente (sin buscar_unidad_vecina) y "Continuar" se habilita', async ({ page }) => {
  const rpcVecina = []
  page.on('request', (r) => r.url().includes('buscar_unidad_vecina') && rpcVecina.push(r.url()))
  const C20 = unidadDePrueba(20)
  await irALugar(page, { flow: flowLugar({ personas: 7 }), unidades: [UNIDAD, C20, unidadDePrueba(21, { bloqueada: true })] })
  await tocarCelda(page, 'carpa-19')
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'elegida')
  await expect(celda(page, 'carpa-20')).toHaveAttribute('data-estado', 'sugerida')
  await expect(pie(page)).toContainText('🏠 Carpa 19 + 🏠 Carpa 20')
  // Chips con los emojis del CRM.
  const grupoChips = page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' })
  await expect(grupoChips.getByRole('button', { name: '🏠 Carpas' })).toBeVisible()
  await expect(grupoChips.getByRole('button', { name: '🏖️ Sombrillas' })).toBeVisible()
  await expect(pie(page)).toContainText('7 personas')
  await expect(continuar(page)).toBeEnabled()
  expect(rpcVecina).toEqual([])
})

test('personas desde el header: sin vecina avisa; grupo grande sale a consulta', async ({ page }) => {
  await irALugar(page, { flow: flowLugar({ unidades: { principal: UNIDAD, sugerida: null } }) })
  const pill = page.getByRole('button', { name: /personas\. Cambiar/ })
  await pill.click()
  // 4 → 8 personas: con capacidad 6 hacen falta dos unidades.
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Una persona más' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText('No hay otra unidad libre para esas fechas.')).toBeVisible()
  await expect(continuar(page)).toBeDisabled()

  await pill.click()
  for (let i = 0; i < 30; i++) await page.getByRole('button', { name: 'Una persona más' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page).toHaveURL(/\/#contacto$/)
  await expect(await mensajeDeConsulta(page)).toHaveValue(/grupo grande.*Personas: 38/)
})

test('plano en vivo: estados, chips, Broadcast → nueva consulta, ↻ y lo elegido que se ocupa', async ({ page }, testInfo) => {
  test.setTimeout(60000)
  const realtime = await simularRealtime(page)
  const C20 = unidadDePrueba(20)
  let tomada = false
  let lecturas = 0
  await prepararPagina(page, { cuenta: null, flow: flowLugar({ personas: 8 }) })
  await page.route('**/rest/v1/rpc/disponibilidad_publica', (route) => {
    lecturas++
    const lista = [{ ...UNIDAD, bloqueada: tomada }, C20, unidadDePrueba(21, { bloqueada: true }), unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lista) })
  })
  await page.goto('/reservar/lugar')
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'libre')

  // Mobile: el primer toque sobre una casilla chica acerca y no elige.
  if (page.viewportSize().width < 768) {
    await celda(page, 'carpa-19').click()
    await expect(page.getByText('Tocá de nuevo para elegir')).toBeVisible()
    await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'libre')
  }

  await tocarCelda(page, 'carpa-19')
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'elegida')
  await expect(celda(page, 'carpa-20')).toHaveAttribute('data-estado', 'sugerida')
  await expect(celda(page, 'carpa-21')).toHaveAttribute('data-estado', 'ocupada')
  await expect(celda(page, 'sombrilla-1')).toHaveAttribute('data-estado', 'libre')
  await expect(page.locator('[data-precio-estimado]')).toContainText('$ 90.000')
  // Leyenda en el slot del marco, a la derecha de "Pasillo A · B · C".
  const leyenda = cuerpo(page).locator('[data-leyenda-plano]')
  await expect(leyenda).toContainText('Tu elección')
  const rotulo = await cuerpo(page).getByText('Pasillo A · B · C').boundingBox()
  const bLeyenda = await leyenda.boundingBox()
  expect(bLeyenda.x).toBeGreaterThanOrEqual(rotulo.x + rotulo.width)
  await page.screenshot({ path: `test-results/reservar-plano-${testInfo.project.name}-estados.png` })

  // Chips.
  await page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' }).getByRole('button', { name: 'Sombrillas' }).click()
  await expect(celda(page, 'carpa-21')).toHaveClass(/opacity-(20|30)/)
  await expect(celda(page, 'sombrilla-1')).toHaveClass(/ring-2/)
  await page.getByRole('group', { name: 'Filtrar el plano por tipo de unidad' }).getByRole('button', { name: 'Todo' }).click()

  // Broadcast `disponibilidad`/`cambio` (simulado) → otra consulta, con debounce.
  await expect.poll(() => realtime.unido()).toBe(true)
  const antesBroadcast = lecturas
  realtime.emitirCambio()
  await expect.poll(() => lecturas, { timeout: 5000 }).toBeGreaterThan(antesBroadcast)

  // Alguien tomó la carpa 19: el próximo aviso la suelta con el mensaje.
  tomada = true
  const antes = lecturas
  await page.getByRole('button', { name: 'Actualizar disponibilidad' }).click()
  await expect.poll(() => lecturas).toBeGreaterThan(antes)
  await expect(page.getByText('Alguien reservó esa unidad recién.')).toBeVisible()
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'ocupada')
  await expect(pie(page)).toContainText('Elegí tu lugar en el plano')
  await expect(continuar(page)).toBeDisabled()
})

test('elegir y deseleccionar', async ({ page }) => {
  await irALugar(page, { unidades: [UNIDAD, unidadDePrueba(20)] })
  await tocarCelda(page, 'carpa-19')
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'elegida')
  await expect(continuar(page)).toBeEnabled()
  await tocarCelda(page, 'carpa-19')
  await expect(celda(page, 'carpa-19')).toHaveAttribute('data-estado', 'libre')
  await expect(continuar(page)).toBeDisabled()
})

test.describe('Elegí por mí', () => {
  test('1 unidad: la primera libre del tipo en el orden del plano', async ({ page }) => {
    const lista = [
      unidadDePrueba(5, { fila: 2 }),
      unidadDePrueba(3, { bloqueada: true }),
      unidadDePrueba(4),
      unidadDePrueba(1, { tipo: 'sombrilla', fila: 1, capacidad: 4 }),
    ]
    await irALugar(page, { unidades: lista })
    await elegiPorMi(page).click()
    await expect(celda(page, 'carpa-4')).toHaveAttribute('data-estado', 'elegida')
    await expect(pie(page)).toContainText('Carpa 4')
    await expect(continuar(page)).toBeEnabled()
    // Se puede cambiar tocando otra.
    await tocarCelda(page, 'carpa-4')
    await tocarCelda(page, 'carpa-5')
    await expect(celda(page, 'carpa-5')).toHaveAttribute('data-estado', 'elegida')
  })

  test('2 unidades: la segunda es la vecina', async ({ page }) => {
    const lista = [unidadDePrueba(10), unidadDePrueba(11, { bloqueada: true }), unidadDePrueba(12), unidadDePrueba(9, { fila: 2 })]
    await irALugar(page, { flow: flowLugar({ personas: 8 }), unidades: lista })
    await elegiPorMi(page).click()
    await expect(celda(page, 'carpa-10')).toHaveAttribute('data-estado', 'elegida')
    await expect(celda(page, 'carpa-12')).toHaveAttribute('data-estado', 'sugerida')
    await expect(continuar(page)).toBeEnabled()
  })

  test('sin lugares: aviso y salida a consulta', async ({ page }) => {
    await irALugar(page, { unidades: [{ ...UNIDAD, bloqueada: true }, unidadDePrueba(1, { tipo: 'sombrilla', capacidad: 4 })] })
    await elegiPorMi(page).click()
    await expect(page.getByText('No quedan lugares libres para esas fechas')).toBeVisible()
    await page.locator('[data-aviso-plano]').getByRole('button', { name: 'Consultar' }).click()
    await expect(page.locator('input[name="nombre"]')).toBeVisible()
  })
})

test('Continuar lleva a Confirmar con lo elegido', async ({ page }) => {
  await irALugar(page, { cuenta: CUENTAS.confirmado })
  await tocarCelda(page, 'carpa-19')
  await continuar(page).click()
  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  await expect(page.locator('[data-resumen-reserva]')).toContainText('Carpa 19')
})
