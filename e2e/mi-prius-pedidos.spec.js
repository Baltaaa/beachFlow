import { test, expect } from '@playwright/test'
import { CARTA, CUENTAS, LOCAL_ACTIVO, LOCAL_PANTALLA, LOCALES, prepararPagina } from './soporte'

// Mi Prius (12/2026): QR de las carpas (/q), entrada pública con tarjetas y el
// pedido a La Boyita por WhatsApp. Locales, carta y crear_pedido_local()
// simulados (soporte.js); WhatsApp (wa.me) interceptado: nunca se sale a la red.

test.describe.configure({ retries: 1 })

const hoyAR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
const LOCALES_ACTIVOS = [LOCAL_ACTIVO, LOCALES[1]]

const MENSAJE_ESPERADO = [
  '*PEDIDO LA BOYITA* · #B-0427',
  '*CARPA 107*',
  'Juan Pérez',
  '',
  '2 x Café con leche — $ 7.000',
  '1 x Tostado de jamón y queso — $ 7.500',
  '',
  '*Total: $ 14.500*',
  'Pago: Efectivo',
  'Nota: uno sin azúcar',
  '',
  'Enviado desde priusplayagrande.com.ar',
].join('\n')

const PEDIDO_OK = {
  ok: true,
  codigo: 'B-0427',
  numero: 427,
  total: 14500,
  unidad_label: 'Carpa 107',
  whatsapp: LOCAL_ACTIVO.whatsapp,
  local: 'La Boyita Café',
  forma_pago: 'efectivo',
  nota: 'uno sin azúcar',
  items: [
    { id: CARTA.items[0].id, nombre: 'Café con leche', precio: 3500, cantidad: 2, subtotal: 7000 },
    { id: CARTA.items[1].id, nombre: 'Tostado de jamón y queso', precio: 7500, cantidad: 1, subtotal: 7500 },
  ],
}

/** Intercepta wa.me y devuelve la URL a la que se fue. */
async function interceptarWhatsapp(page) {
  const destino = { url: null }
  await page.route('https://wa.me/**', (route) => {
    destino.url = route.request().url()
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>whatsapp</p>' })
  })
  return destino
}

/** En el celular el form de completar datos arranca cerrado (la entrada no scrollea). */
async function abrirCompletar(page) {
  await expect(page.locator('[data-completar-mi-prius]')).toBeVisible()
  if (page.viewportSize().width < 768) await page.locator('[data-abrir-completar]').click()
}

async function sembrarDataLayer(page) {
  await page.addInitScript(() => {
    window.dataLayer = window.dataLayer ?? []
  })
}

async function armarPedido(page) {
  await page.goto('/mi-prius/pedir/laboyita')
  await expect(page.getByRole('heading', { level: 1, name: 'La Boyita Café' })).toBeVisible()
  await expect(page.locator('[data-estado-local]')).toHaveText('Abierto')
  await page.getByRole('button', { name: 'Agregar Café con leche' }).click()
  await page.getByRole('button', { name: 'Agregar otro Café con leche' }).click()
  await page.getByRole('button', { name: 'Agregar Tostado de jamón y queso' }).click()
  await expect(page.locator('[data-ver-pedido]')).toHaveText(/Ver pedido · 3 ítems · \$\s14\.500/)
  await page.locator('[data-ver-pedido]').click()
  const checkout = page.locator('[data-checkout]')
  await expect(checkout).toBeVisible()
  return checkout
}

async function completarCheckout(checkout) {
  const enviar = checkout.locator('[data-enviar-pedido]')
  await expect(enviar).toBeDisabled()
  await checkout.getByLabel('Nombre').fill('Juan')
  await checkout.getByLabel('Apellido').fill('Pérez')
  await checkout.getByRole('radio', { name: 'Carpa' }).click()
  await checkout.getByRole('textbox', { name: /Número/ }).fill('107')
  await checkout.getByPlaceholder('Ej.: uno sin azúcar').fill('uno sin azúcar')
  await expect(checkout.locator('[data-resumen-unidad]')).toContainText('CARPA 107')
  await expect(enviar).toBeEnabled()
  return enviar
}

test('QR: /q y /Q llevan a /mi-prius?origen=qr, con La Boyita primera y destacada', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: null, pedidos: { locales: LOCALES_ACTIVOS } })
  await sembrarDataLayer(page)
  await page.goto('/q')
  await expect(page).toHaveURL(/\/mi-prius\?origen=qr$/)
  await expect(page).toHaveTitle('Mi Prius · Prius Playa Grande')
  const tarjetas = page.locator('.mp-tarjetas > *')
  await expect(tarjetas.first()).toHaveAttribute('data-tarjeta-local', 'laboyita')
  await expect(tarjetas.first()).toHaveClass(/destacada/)
  await expect(tarjetas.nth(1)).toHaveAttribute('data-tarjeta-local', 'mercadoplaya')
  await expect(tarjetas.nth(1)).toContainText('Próximamente')
  await expect(tarjetas.first()).toContainText('Abierto')
  // qr_escaneo, sin datos personales.
  const eventos = await page.evaluate(() => window.dataLayer.map((e) => e.event))
  expect(eventos).toContain('qr_escaneo')
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-entrada-qr.png`, fullPage: true })

  await page.goto('/Q')
  await expect(page).toHaveURL(/\/mi-prius\?origen=qr$/)
  await page.goto('/mi-cuenta')
  await expect(page).toHaveURL(/\/mi-prius$/)
})

test('entrada sin sesión: Google arriba (sin tapar el café) y candado en lo personal', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  let destino = null
  await page.route('**/auth/v1/authorize**', (route) => {
    destino = new URL(route.request().url()).searchParams.get('redirect_to')
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>google</p>' })
  })
  await page.goto('/mi-prius')
  const arriba = page.locator('[data-centro-sin-sesion]')
  await expect(arriba).toBeVisible()
  const cafe = page.locator('[data-tarjeta-local="laboyita"]')
  // Los locales del mock están inactivos: "Próximamente", sin link.
  await expect(cafe).toContainText('Próximamente')
  await expect(cafe).toHaveAttribute('aria-disabled', 'true')
  const cajaArriba = await arriba.boundingBox()
  const cajaCafe = await cafe.boundingBox()
  expect(cajaArriba.y + cajaArriba.height).toBeLessThanOrEqual(cajaCafe.y)
  const personales = page.locator('[data-tarjeta-personal]')
  await expect(personales).toHaveCount(4)
  await expect(personales.first()).toContainText('Entrá con Google para verlo.')
  const origen = new URL(page.url()).origin
  await page.locator('[data-tarjeta-personal="/mi-prius/unidad"]').click()
  await expect.poll(() => destino).toBe(`${origen}/mi-prius/unidad`)
})

test('entrada con vínculo pendiente: aviso de recepción, sin datos de la ficha', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.pendiente, nombreGoogle: 'Lucía Pérez' })
  await page.goto('/mi-prius')
  await expect(page.locator('[data-aviso-pendiente]')).toContainText('Estamos confirmando tu cuenta con recepción')
  await expect(page.locator('[data-tarjeta-personal="/mi-prius/unidad"]')).toContainText('Estamos confirmando tu cuenta con recepción')
})

test('entrada con vínculo ninguno: completar datos con la unidad (regla 2b)', async ({ page }) => {
  let payload = null
  await prepararPagina(page, { cuenta: CUENTAS.ninguno })
  await page.route('**/rest/v1/rpc/completar_cuenta', (route) => {
    payload = route.request().postDataJSON()
    return route.fulfill({ status: 200, contentType: 'application/json', json: { ok: true, vinculo: 'pendiente', email: CUENTAS.ninguno.email, reservas_web: [] } })
  })
  await page.goto('/mi-prius')
  await abrirCompletar(page)
  const form = page.locator('[data-completar-mi-prius] form[data-datos="ninguno"]')
  await expect(form).toBeVisible()
  await expect(form.getByText('¿En qué carpa o sombrilla estás hoy?')).toBeVisible()
  await expect(form.getByText('Nos ayuda a encontrar tu reserva')).toBeVisible()
  await expect(form.locator('input').first()).toHaveValue('Lucas')
  await form.locator('input[type="tel"]').fill('+54 223 576 5482')
  await form.getByRole('radio', { name: 'Sombrilla' }).click()
  await form.getByRole('textbox', { name: /Número/ }).fill('41')
  await form.getByRole('button', { name: /Guardar|Continuar/ }).click()
  await expect(form.getByText('Las sombrillas van del 1 al 40.')).toBeVisible()
  await form.getByRole('textbox', { name: /Número/ }).fill('12')
  await form.getByRole('button', { name: /Guardar|Continuar/ }).click()
  await expect(page.locator('[data-aviso-pendiente]')).toContainText('Recibimos tus datos. Recepción va a confirmar tu cuenta en breve.')
  expect(payload.p).toMatchObject({ nombre: 'Lucas', apellido: 'Fernández', unidad_tipo: 'sombrilla', unidad_numero: 12 })
})

test('entrada con vínculo ninguno: conflicto → "Acercate a recepción con tu DNI"', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.ninguno })
  await page.route('**/rest/v1/rpc/completar_cuenta', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', json: { ...CUENTAS.ninguno, reservas_web: [] } }),
  )
  await page.goto('/mi-prius')
  await abrirCompletar(page)
  const form = page.locator('[data-completar-mi-prius] form')
  await form.locator('input[type="tel"]').fill('+54 223 576 5482')
  await form.getByRole('button', { name: /Guardar|Continuar/ }).click()
  await expect(page.locator('[data-completar-conflicto]')).toContainText('No pudimos identificarte automáticamente. Acercate a recepción con tu DNI.')
})

test('pedido a La Boyita: carta, checkout, crear_pedido_local y WhatsApp con el mensaje exacto', async ({ page }, testInfo) => {
  let cuerpo = null
  await prepararPagina(page, {
    cuenta: null,
    pedidos: {
      locales: LOCALES_ACTIVOS,
      crearPedido: (route) => {
        cuerpo = route.request().postDataJSON()
        return route.fulfill({ status: 200, contentType: 'application/json', json: PEDIDO_OK })
      },
    },
  })
  await sembrarDataLayer(page)
  const whatsapp = await interceptarWhatsapp(page)

  await page.goto('/mi-prius/pedir/laboyita')
  // Sin stock: atenuado y sin stepper. Alcohol: el aviso.
  const medialuna = page.locator('[data-item="Medialuna"]')
  await expect(medialuna).toContainText('Sin stock')
  await expect(medialuna.getByRole('button')).toHaveCount(0)
  await expect(page.locator('[data-item="Cerveza"]')).toContainText('Venta de alcohol solo a mayores de 18. Podemos pedirte DNI al entregar.')
  // Stepper con área táctil ≥ 44px.
  const agregar = page.getByRole('button', { name: 'Agregar Café con leche' })
  const caja = await agregar.boundingBox()
  expect(caja.width).toBeGreaterThanOrEqual(44)
  expect(caja.height).toBeGreaterThanOrEqual(44)

  const checkout = await armarPedido(page)
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-checkout.png`, fullPage: true })
  const enviar = await completarCheckout(checkout)
  await enviar.click()

  await expect.poll(() => whatsapp.url).not.toBeNull()
  // Que termine la navegación a wa.me antes de volver (si no, el goto de abajo se pisa con ella).
  await page.waitForURL(/^https:\/\/wa\.me\//)
  const url = new URL(whatsapp.url)
  expect(url.origin + url.pathname).toBe(`https://wa.me/${LOCAL_ACTIVO.whatsapp}`)
  expect(url.searchParams.get('text')).toBe(MENSAJE_ESPERADO)
  // Al servidor solo van id y cantidad: el precio lo pone crear_pedido_local().
  expect(cuerpo).toMatchObject({ p_local: 'laboyita', p_unidad_tipo: 'carpa', p_unidad_numero: 107, p_nombre: 'Juan', p_apellido: 'Pérez', p_forma_pago: 'efectivo', p_nota: 'uno sin azúcar' })
  expect(cuerpo.p_items).toEqual([
    { id: CARTA.items[0].id, cantidad: 2 },
    { id: CARTA.items[1].id, cantidad: 1 },
  ])

  // Al volver: la confirmación, carrito vacío y los datos guardados (unidad de hoy).
  await page.goto('/mi-prius/pedir/laboyita')
  const confirmacion = page.locator('[data-pedido-generado="B-0427"]')
  await expect(confirmacion).toContainText('Pedido #B-0427 generado.')
  await expect(confirmacion).toContainText('Tocá Enviar en WhatsApp para que le llegue al café.')
  await expect(confirmacion.getByRole('link', { name: 'Abrir WhatsApp de nuevo' })).toHaveAttribute('href', whatsapp.url)
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem('prius_datos_pedido')))
  expect(guardado).toEqual({ nombre: 'Juan', apellido: 'Pérez', unidad: { tipo: 'carpa', numero: 107, fecha: hoyAR() } })
  expect(await page.evaluate(() => localStorage.getItem('prius_carrito_laboyita'))).toBeNull()

  // "Hacer otro pedido": la carta de nuevo; el checkout ya viene precargado.
  await confirmacion.getByRole('button', { name: 'Hacer otro pedido' }).click()
  await page.getByRole('button', { name: 'Agregar Café con leche' }).click()
  await page.locator('[data-ver-pedido]').click()
  await expect(page.locator('[data-checkout]').getByLabel('Nombre')).toHaveValue('Juan')
  await expect(page.locator('[data-checkout] [data-resumen-unidad]')).toContainText('CARPA 107')
})

test('pedido: error de negocio (LIMITE_PEDIDOS) → mensaje claro y sin WhatsApp', async ({ page }) => {
  await prepararPagina(page, {
    cuenta: null,
    pedidos: {
      locales: LOCALES_ACTIVOS,
      crearPedido: (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', json: { ok: false, error: 'LIMITE_PEDIDOS', mensaje: 'Ya se hicieron varios pedidos desde esta unidad. Esperá unos minutos.' } }),
    },
  })
  const whatsapp = await interceptarWhatsapp(page)
  const checkout = await armarPedido(page)
  const enviar = await completarCheckout(checkout)
  await enviar.click()
  await expect(checkout.locator('[data-error-pedido]')).toContainText('Ya se hicieron varios pedidos desde esta unidad')
  await page.waitForTimeout(500)
  expect(whatsapp.url).toBeNull()
})

test('pedido: error de red → WhatsApp igual, con precios de la carta y sin código', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, pedidos: { locales: LOCALES_ACTIVOS, crearPedido: (route) => route.abort('failed') } })
  const whatsapp = await interceptarWhatsapp(page)
  const checkout = await armarPedido(page)
  const enviar = await completarCheckout(checkout)
  await enviar.click()
  await expect.poll(() => whatsapp.url).not.toBeNull()
  const texto = new URL(whatsapp.url).searchParams.get('text')
  expect(texto.split('\n')[0]).toBe('*PEDIDO LA BOYITA*')
  expect(texto).toBe(MENSAJE_ESPERADO.replace(' · #B-0427', ''))
})

test('pedido por WhatsApp: el botón dice "Enviar pedido por WhatsApp"', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, pedidos: { locales: LOCALES_ACTIVOS } })
  const checkout = await armarPedido(page)
  await expect(checkout.locator('[data-enviar-pedido]')).toHaveText('Enviar pedido por WhatsApp')
})

// Local que recibe por pantalla: crear_pedido_local() devuelve recibe_por
// 'pantalla' y whatsapp null; nunca se abre WhatsApp.
const LOCALES_PANTALLA = [LOCAL_PANTALLA, LOCALES[1]]

test('pedido por pantalla: "Enviar pedido", sin WhatsApp y "Pedido B-0427 enviado al café"', async ({ page }) => {
  await prepararPagina(page, {
    cuenta: null,
    pedidos: {
      locales: LOCALES_PANTALLA,
      crearPedido: (route) => route.fulfill({ status: 200, contentType: 'application/json', json: { ...PEDIDO_OK, recibe_por: 'pantalla', whatsapp: null } }),
    },
  })
  const whatsapp = await interceptarWhatsapp(page)
  const checkout = await armarPedido(page)
  const enviar = await completarCheckout(checkout)
  await expect(enviar).toHaveText('Enviar pedido')
  await enviar.click()

  const confirmacion = page.locator('[data-pedido-enviado="B-0427"]')
  await expect(confirmacion.getByRole('heading')).toHaveText('Pedido B-0427 enviado al café')
  await expect(page.locator('[data-checkout]')).toHaveCount(0)
  const resumen = confirmacion.locator('[data-resumen-pedido] li')
  await expect(resumen).toHaveCount(2)
  await expect(resumen.nth(0)).toContainText('2 x Café con leche')
  await expect(resumen.nth(1)).toContainText('1 x Tostado de jamón y queso')
  await expect(confirmacion.locator('.pd-total')).toContainText(/\$\s14\.500/)
  await expect(confirmacion.locator('[data-resumen-unidad]')).toHaveText(/Te lo llevamos a\s*CARPA 107/)
  await expect(confirmacion.getByRole('link', { name: /WhatsApp/ })).toHaveCount(0)
  expect(page.url()).toContain('/mi-prius/pedir/laboyita')
  await page.waitForTimeout(500)
  expect(whatsapp.url).toBeNull()
  expect(await page.evaluate(() => localStorage.getItem('prius_carrito_laboyita'))).toBeNull()
})

test('pedido por pantalla: error de red → mensaje de conexión, sin WhatsApp y el carrito como estaba', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, pedidos: { locales: LOCALES_PANTALLA, crearPedido: (route) => route.abort('failed') } })
  const whatsapp = await interceptarWhatsapp(page)
  const checkout = await armarPedido(page)
  const enviar = await completarCheckout(checkout)
  await enviar.click()
  await expect(checkout.locator('[data-error-pedido]')).toHaveText('No pudimos enviar el pedido. Revisá tu conexión y probá de nuevo.')
  await expect(enviar).toBeEnabled()
  await expect(checkout.locator('.pd-lineas li')).toHaveCount(2)
  await page.waitForTimeout(500)
  expect(whatsapp.url).toBeNull()
  // Al cerrar el checkout, el pedido sigue ahí.
  await checkout.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.locator('[data-ver-pedido]')).toHaveText(/Ver pedido · 3 ítems · \$\s14\.500/)
})

test('pedido por pantalla: PANTALLA_DESCONECTADA → el mensaje de la RPC, sin WhatsApp', async ({ page }) => {
  const mensaje = 'El café no está recibiendo pedidos online en este momento. Podés pedir en la barra.'
  await prepararPagina(page, {
    cuenta: null,
    pedidos: {
      locales: LOCALES_PANTALLA,
      crearPedido: (route) => route.fulfill({ status: 200, contentType: 'application/json', json: { ok: false, error: 'PANTALLA_DESCONECTADA', mensaje } }),
    },
  })
  const whatsapp = await interceptarWhatsapp(page)
  const checkout = await armarPedido(page)
  const enviar = await completarCheckout(checkout)
  await enviar.click()
  await expect(checkout.locator('[data-error-pedido]')).toHaveText(mensaje)
  await page.waitForTimeout(500)
  expect(whatsapp.url).toBeNull()
})

test('pedido: el carrito sobrevive al login con Google y el checkout vuelve abierto', async ({ page }) => {
  await prepararPagina(page, { cuenta: null, pedidos: { locales: LOCALES_ACTIVOS } })
  let destino = null
  await page.route('**/auth/v1/authorize**', (route) => {
    destino = new URL(route.request().url()).searchParams.get('redirect_to')
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>google</p>' })
  })
  const checkout = await armarPedido(page)
  // El carrito ya está en localStorage antes de irse a Google.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('prius_carrito_laboyita')))).toEqual({
    [CARTA.items[0].id]: 2,
    [CARTA.items[1].id]: 1,
  })
  await checkout.locator('[data-checkout-google]').click()
  await expect.poll(() => destino).toMatch(/\/mi-prius\/pedir\/laboyita\?checkout=1$/)
  // Vuelta de Google: el checkout abierto con el mismo carrito.
  await page.goto('/mi-prius/pedir/laboyita?checkout=1')
  const vuelta = page.locator('[data-checkout]')
  await expect(vuelta).toBeVisible()
  await expect(vuelta.locator('.pd-lineas li')).toHaveCount(2)
  await expect(vuelta.locator('.pd-total')).toContainText('14.500')
  await expect(page).toHaveURL(/\/mi-prius\/pedir\/laboyita$/)
})

test('pedido con cuenta confirmada: nombre del cliente y la unidad de hoy precargados', async ({ page }) => {
  const hoy = hoyAR()
  const cuenta = { ...CUENTAS.confirmado, unidades_vigentes: [{ tipo: 'carpa', numero: 19, tipo_alquiler: 'temporada', desde: hoy, hasta: hoy }] }
  await prepararPagina(page, { cuenta, pedidos: { locales: LOCALES_ACTIVOS } })
  const checkout = await armarPedido(page)
  await expect(checkout.getByLabel('Nombre')).toHaveValue('Mariana')
  await expect(checkout.getByLabel('Apellido')).toHaveValue('Gómez')
  await expect(checkout.locator('[data-resumen-unidad]')).toContainText('CARPA 19')
  await expect(checkout.getByText('¿Estás en otra unidad? Cambiala acá.')).toBeVisible()
  await expect(checkout.locator('[data-checkout-google]')).toHaveCount(0)
})

test('pedido: local inactivo → "Próximamente", sin pedir', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  await page.goto('/mi-prius/pedir/laboyita')
  await expect(page.locator('[data-local-proximamente]')).toContainText('Próximamente')
  await expect(page.getByRole('button', { name: 'Agregar Café con leche' })).toHaveCount(0)
})

test('Pedidos (con sesión): locales y "Mis pedidos" de la cuenta', async ({ page }) => {
  const pedido = { id: 'p1', numero: 427, codigo: 'B-0427', local_id: 'laboyita', unidad_label: 'Carpa 107', total: 14500, estado: 'generado', created_at: new Date().toISOString(), user_id: '00000000-0000-4000-8000-000000000001' }
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, pedidos: { locales: LOCALES_ACTIVOS, pedidos: [pedido] } })
  await page.goto('/mi-prius/pedidos')
  const tab = page.locator('[data-tab-pedidos]')
  await expect(tab.locator('[data-local="laboyita"]')).toHaveAttribute('href', '/mi-prius/pedir/laboyita')
  const fila = tab.locator('[data-pedido="B-0427"]')
  await expect(fila).toContainText('#B-0427 · Carpa 107')
  await expect(fila).toContainText('La Boyita')
  await expect(fila).toContainText('Generado')
  // Hoy: la tarjeta "¿Antojo?" con La Boyita activa.
  await page.goto('/mi-prius/hoy')
  await expect(page.locator('[data-tarjeta-antojo]')).toHaveAttribute('href', '/mi-prius/pedir/laboyita')
})
