import { test, expect } from '@playwright/test'
import { CUENTAS, prepararPagina } from './soporte'

// Fase 6B, Tareas 5 y 6 — /mi-prius (antes /mi-cuenta) con sus tabs y la redirección de
// /r/:codigo. Sesión y mi_cuenta() simulados (ver soporte.js): confirmado con
// unidad, confirmado sin unidad, pendiente y sin sesión. Las fechas se arman
// alrededor de HOY (Argentina) para que "Hoy" tenga sentido cualquier día.

test.describe.configure({ retries: 1 })

const hoyAR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
const masDias = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const HOY = hoyAR()

const reserva = (codigo, estado, desde, hasta = desde, numero = 19) => ({
  codigo,
  estado,
  unidades: [{ tipo: 'carpa', numero }],
  desde,
  hasta,
  total: 45000,
  saldo: estado === 'confirmada' ? 0 : 45000,
})

const RESERVA_PROXIMA = reserva('PRIUS-A3X9K2', 'preconfirmada', masDias(HOY, 7))
const RESERVA_VENCIDA = reserva('PRIUS-B7Y4M8', 'vencida', masDias(HOY, -20))
const RESERVA_HOY = reserva('PRIUS-C2D3E4', 'preconfirmada', HOY, HOY, 44)
const TEMPORADA = { tipo: 'carpa', numero: 133, tipo_alquiler: 'temporada', desde: masDias(HOY, -10), hasta: masDias(HOY, 100) }

const CASOS = {
  // Confirmado con unidad de temporada vigente y reservas web.
  'confirmado-con-unidad': {
    ...CUENTAS.confirmado,
    unidades_vigentes: [TEMPORADA],
    reservas_web: [RESERVA_PROXIMA, RESERVA_VENCIDA],
  },
  // Confirmado sin unidad y sin reservas web.
  'confirmado-sin-unidad': { ...CUENTAS.confirmado, unidades_vigentes: [], reservas_web: [] },
  // Pendiente con una reserva web de hoy (hecha con esta cuenta).
  pendiente: { ...CUENTAS.pendiente, reservas_web: [RESERVA_HOY] },
}

const TABS = ['hoy', 'unidad', 'reservas', 'pedidos', 'actividades']
const LABEL_TAB = { hoy: 'Hoy', unidad: 'Mi unidad', reservas: 'Reservas', pedidos: 'Pedidos', actividades: 'Actividades' }

// H1 de Bolt en dos líneas: "Todo lo tuyo," / "en un lugar." (la segunda en <em>).
const TITULO = /Todo lo tuyo,\s*en un lugar\./

async function abrir(page, ruta) {
  await page.goto(ruta)
  await expect(page.getByRole('heading', { level: 1, name: TITULO })).toBeVisible()
}

// Colores de la referencia de Bolt (criterios de aceptación del rebranding).
async function colores(page) {
  return page.evaluate(() => {
    const fondo = (sel) => {
      const el = document.querySelector(sel)
      return el ? getComputedStyle(el).backgroundColor : null
    }
    // RESERVÁ del header único (Navbar): el visible en este ancho.
    const reserva = [...document.querySelectorAll('[data-reserva-navbar]')].find((el) => el.offsetParent !== null)
    return {
      topbarVieja: document.querySelectorAll('.prius-account .topbar').length,
      tabActiva: fondo('.prius-account .tab.active'),
      banda: fondo('.prius-account .quick-actions'),
      reserva: reserva ? getComputedStyle(reserva).backgroundColor : null,
    }
  })
}

for (const [caso, cuenta] of Object.entries(CASOS)) {
  test(`/mi-prius ${caso}: cada tab`, async ({ page }, testInfo) => {
    test.setTimeout(60000)
    const errores = []
    page.on('pageerror', (e) => errores.push(e.message))
    let lecturas = 0
    await prepararPagina(page, { cuenta, nombreGoogle: caso === 'pendiente' ? 'Lucía Pérez' : 'Mariana Gómez' })
    page.on('request', (r) => {
      if (r.url().includes('/rpc/mi_cuenta')) lecturas++
    })

    await abrir(page, '/mi-prius/hoy')
    await expect(page).toHaveURL(/\/mi-prius\/hoy$/)
    // Se refresca al entrar a la sección (y una sola vez: el store comparte).
    await expect.poll(() => lecturas).toBeGreaterThanOrEqual(1)

    const tarjeta = page.locator('[data-tarjeta-qr]')
    if (caso === 'confirmado-con-unidad') {
      await expect(tarjeta).toHaveAttribute('data-tarjeta-qr', 'reserva')
      await expect(tarjeta).toContainText('PRIUS-A3X9K2')
      await expect(tarjeta).toContainText('Mostrá este QR en recepción')
      await expect(tarjeta.getByRole('img', { name: 'QR de la reserva PRIUS-A3X9K2' })).toBeVisible()
      await expect(tarjeta.locator('[data-nombre-cuenta]')).toHaveText('Mariana Gómez')
    } else if (caso === 'confirmado-sin-unidad') {
      await expect(tarjeta).toHaveAttribute('data-tarjeta-qr', 'vacia')
      await expect(tarjeta.getByRole('link', { name: 'Reservar' })).toBeVisible()
    } else {
      await expect(tarjeta).toHaveAttribute('data-tarjeta-qr', 'reserva')
      await expect(tarjeta).toContainText('PRIUS-C2D3E4')
      // Nada del cliente existente: el nombre es el de Google.
      await expect(tarjeta.locator('[data-nombre-cuenta]')).toHaveText('Lucía Pérez')
      await expect(page.locator('[data-aviso-pendiente]')).toContainText('Tu cuenta se confirma en recepción')
    }

    for (const tab of TABS) {
      await page.getByRole('navigation', { name: 'Secciones de tu cuenta' }).getByRole('link', { name: LABEL_TAB[tab], exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`/mi-prius/${tab}$`))
      const contenido = page.locator('main')
      if (tab === 'hoy') {
        if (caso === 'confirmado-con-unidad') {
          await expect(contenido.locator('[data-unidad="carpa-133"]')).toContainText('Temporada')
          await expect(contenido.locator('[data-reserva]')).toHaveCount(0)
        } else if (caso === 'confirmado-sin-unidad') {
          await expect(contenido.getByText('Todavía no tenés actividades programadas para hoy.')).toBeVisible()
        } else {
          await expect(contenido.locator('[data-reserva="PRIUS-C2D3E4"]')).toBeVisible()
        }
      }
      if (tab === 'unidad') {
        if (caso === 'confirmado-con-unidad') await expect(contenido.locator('[data-unidad="carpa-133"]')).toBeVisible()
        else if (caso === 'pendiente') await expect(contenido.getByText('Cuando confirmemos tu cuenta en recepción')).toBeVisible()
        else await expect(contenido.getByText('Todavía no tenés una unidad asignada')).toBeVisible()
      }
      if (tab === 'reservas') {
        const filas = contenido.locator('[data-reserva]')
        await expect(filas).toHaveCount(cuenta.reservas_web.length)
        if (caso === 'confirmado-con-unidad') {
          await expect(filas.first()).toContainText('Preconfirmada — pagás al llegar')
          await expect(filas.nth(1)).toContainText('Vencida')
          await expect(filas.first()).toContainText('Saldo $ 45.000')
        }
      }
      if (tab === 'pedidos') {
        // Los locales (inactivos en el mock: sin link) y "Mis pedidos" vacío.
        await expect(contenido.locator('[data-local="laboyita"]')).toContainText('Próximamente')
        await expect(contenido.getByRole('heading', { name: 'Mis pedidos' })).toBeVisible()
        await expect(contenido.getByText('Todavía no hiciste pedidos')).toBeVisible()
      }
      if (tab === 'actividades') {
        await expect(contenido.getByText('Próximamente: actividades recreativas del balneario')).toBeVisible()
      }
      await page.waitForTimeout(150)
      await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-${caso}-${tab}.png`, fullPage: true })
    }

    // Detalle de una reserva con su QR.
    if (cuenta.reservas_web.length) {
      const codigo = cuenta.reservas_web[0].codigo
      await page.getByRole('navigation', { name: 'Secciones de tu cuenta' }).getByRole('link', { name: 'Reservas' }).click()
      await page.locator(`[data-reserva="${codigo}"]`).click()
      await expect(page).toHaveURL(new RegExp(`/mi-prius/reservas/${codigo}$`))
      const detalle = page.locator(`[data-detalle-reserva="${codigo}"]`)
      await expect(detalle.getByRole('img', { name: `QR de la reserva ${codigo}` })).toBeVisible()
      await expect(detalle.getByRole('link', { name: 'Descargar QR' })).toBeVisible()
      await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-${caso}-detalle.png`, fullPage: true })
    }

    // Una sola lectura de mi_cuenta() aunque se navegó por todas las tabs.
    expect(lecturas).toBe(1)
    expect(errores).toEqual([])
  })
}

test('/mi-prius confirmado con unidad y sin reservas web: la tarjeta muestra la unidad sin QR', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: { ...CUENTAS.confirmado, unidades_vigentes: [TEMPORADA], reservas_web: [] } })
  await abrir(page, '/mi-prius/unidad')
  const tarjeta = page.locator('[data-tarjeta-qr]')
  await expect(tarjeta).toHaveAttribute('data-tarjeta-qr', 'unidad')
  await expect(tarjeta).toContainText('Carpa 133 · Temporada')
  await expect(tarjeta).toContainText('Tu QR personal para pedidos y actividades llega pronto')
  await expect(tarjeta.getByRole('img')).toHaveCount(0)
  // Sin reserva no hay código que copiar ni botón de reservar en la tarjeta.
  await expect(tarjeta.getByRole('button', { name: /Copiar código/ })).toHaveCount(0)
  await expect(tarjeta.getByRole('link', { name: 'Reservar' })).toHaveCount(0)
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-unidad-sin-qr.png`, fullPage: true })
})

test('/mi-prius sin sesión: candado, "Entrar con Google" y vuelve a la misma pestaña', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: null })
  let destino = null
  await page.route('**/auth/v1/authorize**', (route) => {
    destino = new URL(route.request().url()).searchParams.get('redirect_to')
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>google</p>' })
  })
  await abrir(page, '/mi-prius/reservas')
  await expect(page.locator('[data-ingresar-cuenta]')).toContainText('Reservas: entrá con tu cuenta')
  await expect(page.locator('[data-tarjeta-qr]')).toHaveCount(0)
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-sin-sesion.png`, fullPage: true })
  const origen = new URL(page.url()).origin
  await page.getByRole('button', { name: /Entrar con Google/ }).click()
  await expect.poll(() => destino).toBe(`${origen}/mi-prius/reservas`)
})

test('menú del navbar: "Mis reservas" lleva a /mi-prius/reservas', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'] })
  await page.goto('/')
  // Desktop: el chip del header. Mobile: la cuenta va adentro del burger.
  if (page.viewportSize().width < 768) await page.locator('header.md\\:hidden').getByRole('button', { name: 'Menu' }).click()
  else await page.locator('header.md\\:block [data-cuenta-navbar] > button').click()
  await page.getByRole('menuitem', { name: 'Mis reservas' }).click()
  await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
  await expect(page.locator('[data-reserva="PRIUS-A3X9K2"]')).toBeVisible()
})

// ── /r/:codigo ────────────────────────────────────────────────────────────
async function mockearConsulta(page, codigo) {
  await page.route('**/functions/v1/consultar-reserva**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        codigo,
        estado: 'preconfirmada',
        unidades: [{ tipo: 'carpa', numero: 19 }],
        desde: RESERVA_PROXIMA.desde,
        hasta: RESERVA_PROXIMA.hasta,
        titular: 'Mariana G.',
        saldo: 45000,
      }),
    }),
  )
}

test('/r/:codigo con sesión y la reserva en su cuenta → /mi-prius/reservas/<codigo>', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'] })
  let consultas = 0
  page.on('request', (r) => {
    if (r.url().includes('consultar-reserva')) consultas++
  })
  await page.goto('/r/PRIUS-A3X9K2')
  await expect(page).toHaveURL(/\/mi-prius\/reservas\/PRIUS-A3X9K2$/)
  await expect(page.locator('[data-detalle-reserva="PRIUS-A3X9K2"]')).toBeVisible()
  // Nunca se mostró la página pública.
  expect(consultas).toBe(0)
})

test('/r/:codigo sin sesión: página pública con el branding y "Ingresá para ver todas tus reservas"', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: null })
  await mockearConsulta(page, 'PRIUS-A3X9K2')
  await page.goto('/r/PRIUS-A3X9K2')
  await expect(page).toHaveURL(/\/r\/PRIUS-A3X9K2$/)
  const tarjeta = page.locator('[data-reserva-publica]')
  await expect(tarjeta).toContainText('PRIUS-A3X9K2')
  await expect(tarjeta).toContainText('Preconfirmada — pagás al llegar')
  await expect(tarjeta.getByRole('img', { name: 'QR de la reserva PRIUS-A3X9K2' })).toBeVisible()
  await expect(page.getByText('Ingresá para ver todas tus reservas')).toBeVisible()
  await page.screenshot({ path: `test-results/r-codigo-${testInfo.project.name}-publica.png`, fullPage: true })
})

test('/r/:codigo con sesión pero de otra cuenta: sigue pública, con link a sus reservas', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-sin-unidad'] })
  await mockearConsulta(page, 'PRIUS-Z9Z9Z9')
  await page.goto('/r/PRIUS-Z9Z9Z9')
  await expect(page.locator('[data-reserva-publica]')).toContainText('PRIUS-Z9Z9Z9')
  await expect(page).toHaveURL(/\/r\/PRIUS-Z9Z9Z9$/)
  await expect(page.getByRole('link', { name: /Ver mis reservas/ })).toHaveAttribute('href', '/mi-prius/reservas')
})

test('Listo → "Ver en Mi Prius" abre la reserva recién creada en /mi-prius', async ({ page }) => {
  // La reserva recién creada ya viene en mi_cuenta() (se refresca al crearla).
  await prepararPagina(page, { cuenta: { ...CUENTAS.confirmado, reservas_web: [RESERVA_PROXIMA] } })
  await page.route('**/functions/v1/crear-reserva-publica', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, codigo: 'PRIUS-A3X9K2', total: 45000 }) }),
  )
  let lecturas = 0
  page.on('request', (r) => {
    if (r.url().includes('/rpc/mi_cuenta')) lecturas++
  })
  await page.goto('/reservar/confirmar')
  await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
  await page.locator('.rv-condiciones input[type="checkbox"]').check()
  await page.locator('[data-confirmar-reserva]').click()
  await expect(page).toHaveURL(/\/reservar\/listo$/, { timeout: 20000 })
  // Al confirmar se vuelve a pedir la cuenta.
  await expect.poll(() => lecturas).toBeGreaterThanOrEqual(2)
  await page.locator('[data-ver-en-cuenta]').click()
  await expect(page).toHaveURL(/\/mi-prius\/reservas\/PRIUS-A3X9K2$/)
  await expect(page.locator('[data-detalle-reserva="PRIUS-A3X9K2"]')).toBeVisible()
})

// ── Rebranding (diseño de Bolt 1:1, 12/2026) ─────────────────────────────
// Los cuatro estados de la tarjeta "Tu pase Prius" y del panel: con reserva,
// sin reserva, sin sesión y vínculo pendiente. Nunca un QR ni un código
// inventado: el QR sale de reservas_web y, sin reserva, no hay ninguno.

test('Bolt · con reserva: QR real, badge, Copiar código, banda teal y "Tu estadía"', async ({ page, context }, testInfo) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'], nombreGoogle: 'Mariana Gómez' })
  await abrir(page, '/mi-prius/hoy')
  const tarjeta = page.locator('[data-tarjeta-qr="reserva"]')
  await expect(tarjeta.locator('.qr-frame').getByRole('img', { name: 'QR de la reserva PRIUS-A3X9K2' })).toBeVisible()
  await expect(tarjeta.locator('.qr-code')).toHaveText('PRIUS-A3X9K2')
  await expect(tarjeta.locator('[data-badge-reserva="preconfirmada"]')).toHaveText(/Preconfirmada — pagás al llegar/)
  await expect(tarjeta.locator('.qr-note')).toHaveText('Mostrá este QR en recepción.')
  // "Miembro desde" no existe: debajo del nombre va el email.
  await expect(tarjeta.locator('.guest-row')).toContainText('cliente@example.com')
  await expect(tarjeta).not.toContainText('Miembro desde')

  // Copiar código → el código real al portapapeles.
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await tarjeta.getByRole('button', { name: /Copiar código/ }).click()
  await expect(tarjeta.getByRole('button', { name: /¡Copiado!/ })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('PRIUS-A3X9K2')

  // Panel: kicker, título de la tab, fecha de hoy y la banda "Tu Prius en el bolsillo".
  await expect(page.locator('.dashboard-heading')).toContainText('Tu experiencia Prius')
  await expect(page.locator('.dashboard-heading h2')).toHaveText('Hoy')
  await expect(page.locator('.date-chip')).toHaveText(/\d{1,2} [a-z]{3}, \d{4}/)
  await expect(page.locator('.quick-actions')).toContainText('Tu Prius en el bolsillo')
  await expect(page.locator('.quick-actions').getByRole('button', { name: /Ver mi QR/ })).toBeVisible()

  // "Tu estadía" con datos reales; lo que no existe todavía, oculto.
  await expect(page.locator('[data-tu-estadia]')).toContainText(/Carpa 19 · /)
  await expect(page.locator('[data-tu-estadia]')).toHaveAttribute('href', '/mi-prius/reservas/PRIUS-A3X9K2')
  await expect(page.getByText('Recomendado para vos')).toHaveCount(0)
  await expect(page.getByText('Ver mis consumos')).toHaveCount(0)
  await expect(page.locator('[data-aviso-pendiente]')).toHaveCount(0)

  // Colores exactos de la referencia.
  expect(await colores(page)).toEqual({
    topbarVieja: 0,
    tabActiva: 'rgb(18, 23, 25)',
    banda: 'rgb(21, 61, 74)',
    reserva: null, // en Mi Prius el header no lleva RESERVÁ
  })
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-bolt-con-reserva.png`, fullPage: true })
})

test('Bolt · sin reserva: marco sin QR, "Reservar", sin banda ni "Tu estadía"', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-sin-unidad'] })
  await abrir(page, '/mi-prius/reservas')
  const tarjeta = page.locator('[data-tarjeta-qr="vacia"]')
  await expect(tarjeta.locator('.qr-frame')).toContainText('Acá aparece el QR de tu próxima reserva')
  await expect(tarjeta.getByRole('img')).toHaveCount(0)
  await expect(tarjeta.locator('.qr-code')).toHaveCount(0)
  await expect(tarjeta.getByRole('button', { name: /Copiar código/ })).toHaveCount(0)
  await expect(tarjeta.getByRole('link', { name: 'Reservar' })).toHaveAttribute('href', '/reservar')
  // Empty state de Bolt con "Reservar ahora".
  const vacio = page.locator('main [data-vacio]')
  await expect(vacio).toContainText('Sin reservas próximas')
  await expect(vacio.getByRole('link', { name: /Reservar ahora/ })).toHaveAttribute('href', '/reservar')
  await expect(page.locator('.quick-actions')).toHaveCount(0)
  await expect(page.locator('[data-tu-estadia]')).toHaveCount(0)
  // Pedidos y Actividades: "Próximamente…" sin botón.
  await page.getByRole('navigation', { name: 'Secciones de tu cuenta' }).getByRole('link', { name: 'Pedidos' }).click()
  await expect(page.locator('.dashboard-heading h2')).toHaveText('Pedidos')
  await expect(page.locator('main [data-vacio]').getByRole('link')).toHaveCount(0)
})

/** Mobile: la cuenta del header vive adentro del burger. */
async function abrirMenuMobile(page) {
  if (page.viewportSize().width >= 768) return
  await page.getByRole('button', { name: 'Menu' }).click()
}

test('Bolt · sin sesión: shell completo, empty-state con Google y "Ingresar" en el header', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  await abrir(page, '/mi-prius/hoy')
  await expect(page.locator('[data-navbar]:visible')).toHaveCount(1)
  await expect(page.locator('.account-footer')).toContainText('PRIUS · PLAYA GRANDE')
  const card = page.locator('.empty-state[data-ingresar-cuenta]')
  await expect(card).toContainText('Hoy: entrá con tu cuenta')
  await expect(card).toContainText('Con tu cuenta de Google ves tus reservas, tu unidad y tu QR.')
  // Card angosta y centrada, como las de /r/:codigo (no los 1120px del contenido).
  const caja = await card.boundingBox()
  const ancho = page.viewportSize().width
  expect(caja.width).toBeLessThanOrEqual(520)
  expect(Math.abs(caja.x + caja.width / 2 - ancho / 2)).toBeLessThanOrEqual(2)
  // BotonGoogle sin re-estilizar: sus clases de Tailwind mandan (12px) y entra en una línea.
  const google = card.getByRole('button', { name: /Entrar con Google/ })
  await expect(google).toBeVisible()
  await expect(google).toHaveCSS('font-size', '12px')
  expect((await google.boundingBox()).height).toBe(40)
  await expect(page.locator('[data-tarjeta-qr]')).toHaveCount(0)
  await abrirMenuMobile(page)
  await expect(page.locator('[data-ingresar-navbar]:visible')).toHaveCount(1)
  await expect(page.locator('[data-cuenta-navbar]')).toHaveCount(0)
})

test('Bolt · vínculo pendiente: aviso en el info-strip, sin botón y sin datos del cliente existente', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS.pendiente, nombreGoogle: 'Lucía Pérez' })
  await abrir(page, '/mi-prius/hoy')
  const aviso = page.locator('.info-strip[data-aviso-pendiente]')
  await expect(aviso).toContainText('Tu cuenta se confirma en recepción')
  await expect(aviso.getByRole('button')).toHaveCount(0)
  if (page.viewportSize().width >= 768) {
    await expect(page.getByRole('button', { name: /^Tu cuenta: Lucía/ })).toBeVisible()
  } else {
    await abrirMenuMobile(page)
    await expect(page.getByRole('menu', { name: 'Tu cuenta' })).toContainText('Lucía Pérez')
    await page.getByRole('button', { name: 'Menu' }).click()
  }
  // Mi unidad: nada del cliente existente.
  await page.getByRole('navigation', { name: 'Secciones de tu cuenta' }).getByRole('link', { name: 'Mi unidad' }).click()
  await expect(page.locator('main [data-unidad]')).toHaveCount(0)
})

test('Bolt · header único: el Navbar de la landing, la cuenta y las secciones a /#seccion', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'], nombreGoogle: 'Mariana Gómez' })
  await abrir(page, '/mi-prius/hoy')
  // Ni la topbar de Bolt ni "Salón de eventos".
  await expect(page.locator('.prius-account .topbar')).toHaveCount(0)
  await expect(page.getByText('Salón de eventos')).toHaveCount(0)
  // Sin RESERVÁ: el que entra a Mi Prius ya está en el balneario.
  await expect(page.locator('[data-reserva-navbar]')).toHaveCount(0)
  const mobile = page.viewportSize().width < 768

  // La cuenta: en desktop el chip con su menú; en mobile, adentro del burger.
  const abrirCuenta = async () => {
    if (mobile) await abrirMenuMobile(page)
    else await page.getByRole('button', { name: /^Tu cuenta: Mariana/ }).click()
    return page.getByRole('menu', { name: 'Tu cuenta' })
  }
  let menu = await abrirCuenta()
  await expect(menu).toContainText('Mariana Gómez')
  await expect(menu).toContainText('cliente@example.com')
  await expect(menu.getByRole('menuitem')).toHaveText(['Mi Prius', 'Mis reservas', 'Cerrar sesión'])
  await menu.getByRole('menuitem', { name: 'Mis reservas' }).click()
  await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
  await expect(page.getByRole('menu', { name: 'Tu cuenta' })).toHaveCount(0)

  // Las secciones de la landing van a /#seccion.
  if (mobile) await abrirMenuMobile(page)
  await page.getByRole('button', { name: 'Opiniones' }).locator('visible=true').click()
  await expect(page).toHaveURL(/\/#testimonios$/)
  await expect(page.locator('#testimonios')).toBeInViewport()

  // Cerrar sesión: el mismo signOut del store; la página vuelve a "Ingresá con Google".
  await abrir(page, '/mi-prius/hoy')
  menu = await abrirCuenta()
  await menu.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(page.locator('[data-ingresar-cuenta]')).toBeVisible()
})

test('Bolt · cargando (skeleton en la grilla) y error con "Reintentar"', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'], nombreGoogle: 'Mariana Gómez' })
  // mi_cuenta() tarda y falla hasta que se "arregla" el servidor.
  let falla = true
  await page.route('**/rest/v1/rpc/mi_cuenta', async (route) => {
    if (falla) {
      await new Promise((r) => setTimeout(r, 1500))
      return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"error"}' })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CASOS['confirmado-con-unidad']) })
  })
  await abrir(page, '/mi-prius/hoy')
  const cargando = page.locator('[data-cargando-cuenta]')
  await expect(cargando).toBeVisible()
  await expect(cargando.locator('.skeleton')).toHaveCount(4)
  const error = page.locator('.empty-state[data-error-cuenta]')
  await expect(error).toContainText('No pudimos cargar tu cuenta', { timeout: 15000 })
  await expect(page.locator('[data-tarjeta-qr]')).toHaveCount(0)
  falla = false
  await error.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.locator('[data-tarjeta-qr="reserva"]')).toBeVisible()
  await expect(error).toHaveCount(0)
})

test('Bolt · tabs por URL: cada ruta abre su tab activa y su título', async ({ page }) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'], nombreGoogle: 'Mariana Gómez' })
  const RUTAS = { hoy: 'Hoy', unidad: 'Mi unidad', reservas: 'Reservas', pedidos: 'Pedidos', actividades: 'Actividades' }
  for (const [ruta, label] of Object.entries(RUTAS)) {
    await abrir(page, `/mi-prius/${ruta}`)
    const tabs = page.getByRole('navigation', { name: 'Secciones de tu cuenta' })
    await expect(tabs.locator('.tab.active')).toHaveText(label)
    await expect(tabs.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.dashboard-heading h2')).toHaveText(label)
  }
  // /mi-prius sola es la entrada (centro de tarjetas); /mi-cuenta redirige ahí.
  await abrir(page, '/mi-prius')
  await expect(page.locator('[data-centro-mi-prius]')).toBeVisible()
  await abrir(page, '/mi-cuenta/reservas')
  await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
})

test('Bolt · detalle: QR de esa reserva, Descargar, Compartir por WhatsApp, Cómo llegar y volver', async ({ page }, testInfo) => {
  await prepararPagina(page, { cuenta: CASOS['confirmado-con-unidad'], nombreGoogle: 'Mariana Gómez' })
  // La vencida: el detalle muestra ESA reserva, no la del pase de la portada.
  await abrir(page, '/mi-prius/reservas/PRIUS-B7Y4M8')
  const detalle = page.locator('[data-detalle-reserva="PRIUS-B7Y4M8"]')
  const tarjeta = detalle.locator('[data-tarjeta-qr="reserva"]')
  await expect(tarjeta.getByRole('img', { name: 'QR de la reserva PRIUS-B7Y4M8' })).toBeVisible()
  await expect(tarjeta.locator('.qr-code')).toHaveText('PRIUS-B7Y4M8')
  await expect(tarjeta.getByRole('link', { name: 'Descargar QR' })).toHaveAttribute('download', 'prius-PRIUS-B7Y4M8.png')
  const panel = detalle.locator('.detail-panel')
  await expect(panel).toContainText('Tu reserva')
  await expect(panel.locator('h2')).toHaveText('PRIUS-B7Y4M8')
  await expect(panel.locator('[data-badge-reserva="vencida"]')).toBeVisible()
  await expect(panel.locator('dt')).toHaveText(['Unidades', 'Fechas', 'Total', 'Saldo'])
  const whatsapp = detalle.getByRole('link', { name: 'Compartir por WhatsApp' })
  await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=.*r%2FPRIUS-B7Y4M8/)
  await expect(detalle.getByRole('link', { name: /Cómo llegar/ })).toHaveAttribute('href', /google\.com\/maps/)
  // En el detalle no van las tabs: vuelve a la lista.
  await expect(page.getByRole('navigation', { name: 'Secciones de tu cuenta' })).toHaveCount(0)
  await page.screenshot({ path: `test-results/mi-prius-${testInfo.project.name}-bolt-detalle.png`, fullPage: true })
  await detalle.getByRole('link', { name: 'Volver a mis reservas' }).click()
  await expect(page).toHaveURL(/\/mi-prius\/reservas$/)
  await expect(page.locator('[data-reserva]')).toHaveCount(2)
})
