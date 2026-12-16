import { test, expect } from '@playwright/test'
import { CUENTAS, prepararPagina } from './soporte'

// Login con Google en "Tus datos" de /reservar/confirmar (antes, el Paso 4).
// Sesión simulada y llamadas interceptadas (soporte.js): nunca un login real.

const confirmar = (page) => page.locator('[data-confirmar-reserva]')
const tusDatos = (page) => page.locator('[data-tus-datos]')

for (const [nombre, cuenta] of [
  ['sin-sesion', null],
  ['confirmado', CUENTAS.confirmado],
  ['ninguno', CUENTAS.ninguno],
  ['pendiente', CUENTAS.pendiente],
]) {
  test(`Tus datos — estado ${nombre}`, async ({ page }, testInfo) => {
    await prepararPagina(page, { cuenta })
    await page.goto('/reservar/confirmar?reserva=continuar')
    await expect(tusDatos(page)).toBeVisible({ timeout: 10000 })

    if (nombre === 'sin-sesion') {
      await expect(page.getByRole('button', { name: /Continuar con Google/i })).toBeVisible()
      await expect(page.getByText('Para reservar y pagar necesitamos identificarte', { exact: false })).toBeVisible()
      await expect(page.getByText('Usamos tu nombre y email de Google', { exact: false })).toBeVisible()
      // Sin sesión no hay ningún campo de datos y no se puede confirmar.
      await expect(tusDatos(page).locator('input')).toHaveCount(0)
      await page.locator('.rv-condiciones input[type="checkbox"]').check()
      await expect(confirmar(page)).toBeDisabled()
    }

    if (nombre === 'confirmado') {
      await expect(page.getByText('Hola, Mariana')).toBeVisible()
      await expect(page.getByText('Tu unidad esta temporada: 🏠 Carpa 19')).toBeVisible()
      await expect(page.getByText('Conectado como cliente@example.com')).toBeVisible()
      await expect(page.getByRole('link', { name: /Algún dato está mal/i })).toBeVisible()
      // La web nunca edita los datos de un cliente existente.
      await expect(tusDatos(page).locator('input')).toHaveCount(0)
    }

    if (nombre === 'ninguno') {
      await expect(tusDatos(page).locator('input[type="text"]').first()).toHaveValue('Lucas')
      await expect(tusDatos(page).locator('input[type="text"]').nth(1)).toHaveValue('Fernández')
      const email = tusDatos(page).locator('input[type="email"]')
      await expect(email).toHaveValue('nuevo@example.com')
      await expect(email).toBeDisabled()
      // Sin completar los datos no se confirma.
      await page.locator('.rv-condiciones input[type="checkbox"]').check()
      await expect(confirmar(page)).toBeDisabled()
    }

    if (nombre === 'pendiente') {
      await expect(page.getByText('Encontramos un registro con esos datos', { exact: false })).toBeVisible()
      await expect(page.getByText('Conectado como pendiente@example.com')).toBeVisible()
      await expect(tusDatos(page).locator('input')).toHaveCount(0)
    }

    if (cuenta) await expect(page.getByRole('button', { name: /Cambiar cuenta/i })).toBeVisible()
    await page.screenshot({ path: `test-results/tus-datos-${nombre}-${testInfo.project.name}.png`, fullPage: true })
  })
}

test('el flow sobrevive a una recarga completa con ?reserva=continuar', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado })
  await page.goto('/reservar/confirmar?reserva=continuar')
  // Desktop: la card de resumen; mobile: la franja de una línea.
  const mobile = page.viewportSize().width < 768
  const resumen = page.locator(mobile ? '[data-resumen-franja]' : '[data-resumen-reserva]')
  const unidad = mobile ? resumen.getByText(/🏠 Carpa 19 · .+ · 4 personas/) : resumen.getByText('🏠 Carpa 19', { exact: true })
  await expect(unidad).toBeVisible({ timeout: 10000 })
  if (!mobile) await expect(resumen.getByText('4', { exact: true })).toBeVisible()
  await expect(page.getByText('Mariana Gómez')).toBeVisible()
  await page.reload()
  await expect(unidad).toBeVisible({ timeout: 10000 })
  await expect.poll(() => new URL(page.url()).searchParams.get('reserva')).toBeNull()
})

// Google/Supabase vuelven con el error en la query y en el fragmento.
for (const { nombre, error, codigo, descripcion, mensaje } of [
  {
    nombre: 'signup_disabled',
    error: 'access_denied',
    codigo: 'signup_disabled',
    descripcion: 'Signups not allowed for this instance',
    mensaje: 'No pudimos crear tu cuenta en este momento. Escribinos por WhatsApp y te ayudamos.',
  },
  {
    nombre: 'cancelado',
    error: 'access_denied',
    codigo: null,
    descripcion: 'The user denied the request',
    mensaje: 'Cancelaste el inicio de sesión con Google. Podés intentarlo de nuevo.',
  },
  {
    nombre: 'otro',
    error: 'server_error',
    codigo: 'unexpected_failure',
    descripcion: 'Unable to exchange external code',
    mensaje: 'No pudimos iniciar sesión con Google. Probá de nuevo.',
  },
]) {
  test(`vuelta de Google con error ${nombre}: aviso en Tus datos y URL limpia`, async ({ page }) => {
    await prepararPagina(page, { cuenta: null })
    const params = new URLSearchParams({ error, error_description: descripcion })
    if (codigo) params.set('error_code', codigo)
    await page.goto(`/reservar/confirmar?reserva=continuar&${params}#${params}`)

    await expect(page.getByText(mensaje, { exact: true })).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('button', { name: /Continuar con Google/i })).toBeVisible()
    await expect.poll(() => new URL(page.url()).search).toBe('')
    await expect.poll(() => new URL(page.url()).hash).toBe('')

    // El flow sigue entero: "Cambiar" vuelve al plano con la unidad elegida.
    await page.locator('[data-cambiar-lugar]:visible').click()
    await expect(page).toHaveURL(/\/reservar\/lugar$/)
    await expect(page.locator('[data-cuerpo-marco] [data-celda="carpa-19"]')).toHaveAttribute('data-estado', 'elegida')
  })
}

// Alta: la respuesta de completar_cuenta() es la cuenta nueva. Se usa directo,
// sin volver a pedir mi_cuenta() ni redibujar el form en silencio.
async function prepararAlta(page, respuestaCompletar) {
  await prepararPagina(page, { cuenta: CUENTAS.ninguno })
  const llamadas = { miCuenta: 0, completar: [], leads: [] }
  await page.route('**/rest/v1/rpc/mi_cuenta', (route) => {
    llamadas.miCuenta += 1
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CUENTAS.ninguno) })
  })
  await page.route('**/rest/v1/rpc/completar_cuenta', (route) => {
    llamadas.completar.push(route.request().postDataJSON())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(respuestaCompletar) })
  })
  await page.route('**/functions/v1/lead-reserva', (route) => {
    llamadas.leads.push(route.request().postDataJSON())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, lead_id: null }) })
  })
  const avisosTurnstile = []
  page.on('console', (m) => {
    if (/Turnstile has not been loaded/i.test(m.text())) avisosTurnstile.push(m.text())
  })

  await page.goto('/reservar/confirmar?reserva=continuar')
  await expect(tusDatos(page).locator('input[type="text"]').first()).toHaveValue('Lucas', { timeout: 10000 })
  await tusDatos(page).locator('input[type="tel"]').fill('+5492235000001')
  await tusDatos(page).locator('input[inputmode="numeric"]').fill('44123457')
  return { llamadas, avisosTurnstile }
}

const guardar = (page) => page.getByRole('button', { name: 'Guardar mis datos' })

test('alta → pendiente: aviso de pendiente, lead y reserva con token de Turnstile', async ({ page }) => {
  const { llamadas, avisosTurnstile } = await prepararAlta(page, CUENTAS.pendiente)
  await guardar(page).click()

  await expect(page.getByText('Encontramos un registro con esos datos', { exact: false })).toBeVisible()
  await expect(tusDatos(page).locator('input')).toHaveCount(0)
  expect(llamadas.completar).toEqual([
    { p: { nombre: 'Lucas', apellido: 'Fernández', telefono_e164: '+5492235000001', dni: '44123457' } },
  ])

  await expect.poll(() => llamadas.leads.length, { timeout: 20000 }).toBeGreaterThan(0)
  expect(llamadas.leads[0].turnstile_token).toBeTruthy()
  expect(llamadas.leads[0].motivo).toBe('form_abandonado')

  const reservas = []
  await page.route('**/functions/v1/crear-reserva-publica', (route) => {
    reservas.push(route.request().postDataJSON())
    return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'rate_limited' }) })
  })
  await page.locator('.rv-condiciones input[type="checkbox"]').check()
  await confirmar(page).click()
  await expect(page.getByText('Probá de nuevo en unos minutos.')).toBeVisible({ timeout: 20000 })
  expect(reservas).toHaveLength(1)
  expect(reservas[0].turnstile_token).toBeTruthy()
  // El cliente nunca manda precios; el email lo toma el servidor del JWT.
  expect(reservas[0]).not.toHaveProperty('total')
  expect(reservas[0].cliente.email).toBeNull()
  expect(reservas[0].unidad_ids).toEqual(['11111111-1111-4111-8111-111111111111'])
  expect(avisosTurnstile).toEqual([])
})

test('alta → respuesta de completar_cuenta usada directo, sin volver al form', async ({ page }) => {
  const { llamadas } = await prepararAlta(page, {
    ...CUENTAS.confirmado,
    email: 'nuevo@example.com',
    cliente: { ...CUENTAS.confirmado.cliente, nombre: 'Lucas', apellido: 'Fernández', email: 'nuevo@example.com' },
    unidades_vigentes: [],
  })
  const miCuentaAntes = llamadas.miCuenta
  await guardar(page).click()
  await expect(page.getByText('Hola, Lucas')).toBeVisible()
  await expect(page.getByText('Completá tus datos', { exact: true })).toHaveCount(0)
  expect(llamadas.miCuenta).toBe(miCuentaAntes)
})

test('alta → completar_cuenta sigue en "ninguno" (conflicto): avisa, no vuelve en silencio', async ({ page }) => {
  await prepararAlta(page, CUENTAS.ninguno)
  await guardar(page).click()
  await expect(page.getByText('No pudimos vincular tu cuenta con esos datos. Escribinos por WhatsApp y te ayudamos.')).toBeVisible()
  await expect(tusDatos(page).locator('input[type="tel"]')).toHaveValue('+5492235000001')
  await expect(guardar(page)).toBeEnabled()
})

for (const { error, respuesta, texto } of [
  {
    error: 'datos_invalidos',
    respuesta: { ok: false, error: 'datos_invalidos', campos: { telefono_e164: 'El teléfono no es válido' } },
    texto: 'Revisá los datos ingresados.',
  },
  {
    error: 'rate_limited',
    respuesta: { ok: false, error: 'rate_limited', mensaje: 'Demasiados intentos. Esperá un momento y probá de nuevo.' },
    texto: 'Demasiados intentos. Esperá un momento y probá de nuevo.',
  },
  {
    error: 'cuenta_personal',
    respuesta: { ok: false, error: 'cuenta_personal', mensaje: 'Esta cuenta es del personal del balneario: no se vincula como cliente.' },
    texto: 'Esta cuenta es del personal del balneario: no se vincula como cliente.',
  },
  {
    error: 'sin_email',
    respuesta: { ok: false, error: 'sin_email' },
    texto: 'Tu cuenta de Google no tiene un email asociado. Probá con otra cuenta.',
  },
]) {
  test(`alta → ok:false ${error}: muestra el error y no vuelve en silencio`, async ({ page }) => {
    await prepararAlta(page, respuesta)
    await guardar(page).click()
    await expect(page.getByText(texto, { exact: true })).toBeVisible()
    if (error === 'datos_invalidos') await expect(page.getByText('El teléfono no es válido')).toBeVisible()
    await expect(page.getByText('Completá tus datos', { exact: true })).toBeVisible()
    await expect(tusDatos(page).locator('input[type="tel"]')).toHaveValue('+5492235000001')
    await expect(guardar(page)).toBeEnabled()
  })
}

// Errores de crear-reserva-publica (los mismos mapeos de api.js). Confirmar
// espera el token de Turnstile (en cola detrás del lead): 20 s de margen.
async function confirmarCon(page, status, body) {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado })
  await page.route('**/functions/v1/crear-reserva-publica', (route) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }),
  )
  await page.goto('/reservar/confirmar')
  await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
  await page.locator('.rv-condiciones input[type="checkbox"]').check()
  await confirmar(page).click()
}

test('sesión vencida (401 login_requerido): vuelve a Tus datos con el aviso, sin perder nada', async ({ page }) => {
  await confirmarCon(page, 401, { ok: false, error: 'login_requerido' })
  await expect(page.locator('[data-aviso-sesion]')).toHaveText('Tu sesión venció, iniciá sesión de nuevo', { timeout: 20000 })
  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  await expect(page.locator('[data-resumen-reserva]')).toContainText('Carpa 19')
  await expect(page.locator('.rv-condiciones input[type="checkbox"]')).toBeChecked()
})

test('límite por cuenta: su texto y la consulta', async ({ page }) => {
  await confirmarCon(page, 200, { ok: false, error: 'limite_por_cuenta' })
  const error = page.locator('.rv-error-confirmar')
  await expect(error).toContainText('Ya tenés el máximo de reservas activas con tu cuenta.', { timeout: 20000 })
  await error.getByRole('button', { name: 'Consultar' }).click()
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
})

test('cuenta del personal al confirmar: su texto', async ({ page }) => {
  await confirmarCon(page, 200, { ok: false, error: 'cuenta_personal' })
  await expect(page.locator('.rv-error-confirmar')).toContainText('Esa cuenta es del personal del balneario.', { timeout: 20000 })
})

test('lugar tomado al confirmar: vuelve a Lugar con el aviso', async ({ page }) => {
  await confirmarCon(page, 200, { ok: false, error: 'unidad_no_disponible' })
  await expect(page).toHaveURL(/\/reservar\/lugar$/, { timeout: 20000 })
  await expect(page.getByText('Alguien reservó esa unidad recién.')).toBeVisible()
})
