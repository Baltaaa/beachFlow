import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

// Soporte compartido de los specs con sesión y flow simulados (Fase 5B, 6B).
// Nunca se hace un login real de Google acá: se siembra una sesión simulada en el storage de auth-js y se
// interceptan mi_cuenta() y las Edge Functions. La prueba real con una cuenta
// de Google se hace a mano sobre la preview (ver CLAUDE.md).

export const SUPABASE_URL = leerEnv('VITE_SUPABASE_URL')
export const PROJECT_REF = new URL(SUPABASE_URL).hostname.split('.')[0]
export const CLAVE_AUTH = `sb-${PROJECT_REF}-auth-token`
export const CLAVE_FLOW = 'prius_reserva_v2'
export const CLAVE_FLOW_V1 = 'prius_reserva_v1'

export function leerEnv(clave) {
  const archivo = readFileSync(new URL('../.env', import.meta.url), 'utf8')
  const linea = archivo.split('\n').find((l) => l.startsWith(`${clave}=`))
  if (!linea) throw new Error(`Falta ${clave} en .env`)
  return linea.slice(clave.length + 1).trim()
}

// JWT sin firmar: auth-js solo lo decodifica para leer exp/sub, y todas las
// llamadas que lo validarían están interceptadas.
export function jwtFalso(payload) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.firma-de-prueba`
}

export function sesionFalsa({ email, nombreGoogle }) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const userId = '00000000-0000-4000-8000-000000000001'
  return {
    access_token: jwtFalso({ sub: userId, email, role: 'authenticated', exp, aud: 'authenticated' }),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: exp,
    refresh_token: 'refresh-de-prueba',
    user: {
      id: userId,
      aud: 'authenticated',
      role: 'authenticated',
      email,
      app_metadata: { provider: 'google', providers: ['google'] },
      user_metadata: { full_name: nombreGoogle, email, email_verified: true },
      created_at: new Date().toISOString(),
    },
  }
}

export const CONFIG = {
  id: true,
  activo: true,
  tipos_alquiler_web: ['dia', 'periodo'],
  hora_corte_noshow: '12:00:00',
  max_unidades_por_reserva: 2,
  max_reservas_activas_por_telefono: 2,
  dias_anticipacion_max: 60,
}

export const UNIDAD = {
  unidad_id: '11111111-1111-4111-8111-111111111111',
  numero: 19,
  tipo: 'carpa',
  fila: 1,
  orden: 19,
  capacidad: 6,
  bloqueada: false,
}

// Otra unidad para los specs con varias: misma fila 1 que la carpa 19 salvo
// que se diga otra cosa, `orden` = número.
export function unidadDePrueba(numero, extra = {}) {
  return {
    ...UNIDAD,
    unidad_id: `11111111-1111-4111-8111-${String(numero).padStart(9, '0')}${(extra.tipo ?? 'carpa').slice(0, 3)}`,
    numero,
    orden: numero,
    ...extra,
  }
}

function fechaDePrueba() {
  return new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
}

// Flow guardado de /reservar (v2): `paso` es 'fechas' | 'lugar' | 'confirmar'.
// Por default, un día dentro de una semana, 4 personas y la carpa 19 elegida.
export function flowGuardado(paso = 'confirmar') {
  const desde = fechaDePrueba()
  return {
    v: 2,
    guardadoEn: Date.now(),
    state: {
      paso,
      fechas: { desde, hasta: desde, tipoAlquiler: 'dia' },
      personas: 4,
      tipo: 'carpa',
      unidades: { principal: UNIDAD, sugerida: null },
      datos: { nombre: '', apellido: '', telefono: '', email: '', dni: '' },
      leadId: null,
      metodoPago: null,
      aceptaCondiciones: false,
      estado: 'idle',
      motivoConsulta: null,
    },
  }
}

// El del overlay viejo de 6 pasos (prius_reserva_v1), para la migración.
export function flowGuardadoV1(paso) {
  const { state } = flowGuardado()
  const { tipo: _tipo, ...resto } = state
  return { v: 1, guardadoEn: Date.now(), state: { ...resto, paso } }
}

// Locales y carta de Mi Prius (priusApp, mi_prius_locales_carta_pedidos).
// Por default los dos inactivos, como el seed real.
export const LOCALES = [
  { id: 'laboyita', nombre: 'La Boyita Café', prefijo: 'B', activo: false, recibe_por: 'whatsapp', whatsapp: null, abre: null, cierra: null, mensaje_cerrado: null, formas_pago: ['efectivo', 'transferencia', 'mercadopago'], tema: { fondo: '#FBEFE2', tinta: '#114542', logo: '/brand/laboyita/logo.svg' }, orden: 1 },
  { id: 'mercadoplaya', nombre: 'Mercado Playa', prefijo: 'M', activo: false, recibe_por: 'whatsapp', whatsapp: null, abre: null, cierra: null, mensaje_cerrado: null, formas_pago: ['efectivo', 'transferencia', 'mercadopago'], tema: {}, orden: 2 },
]
export const LOCAL_ACTIVO = { ...LOCALES[0], activo: true, whatsapp: '5492235555555' }
// La Boyita recibiendo por la pantalla del café (sin WhatsApp).
export const LOCAL_PANTALLA = { ...LOCAL_ACTIVO, recibe_por: 'pantalla', whatsapp: null }
export const CARTA = {
  categorias: [
    { id: 'c1', nombre: 'Cafetería', orden: 1 },
    { id: 'c2', nombre: 'Bebidas', orden: 2 },
  ],
  items: [
    { id: '00000000-0000-4000-8000-0000000000a1', categoria_id: 'c1', nombre: 'Café con leche', descripcion: 'Con leche espumada', precio: 3500, disponible: true, alcohol: false, orden: 1 },
    { id: '00000000-0000-4000-8000-0000000000a2', categoria_id: 'c1', nombre: 'Tostado de jamón y queso', descripcion: null, precio: 7500, disponible: true, alcohol: false, orden: 2 },
    { id: '00000000-0000-4000-8000-0000000000a3', categoria_id: 'c1', nombre: 'Medialuna', descripcion: null, precio: 1200, disponible: false, alcohol: false, orden: 3 },
    { id: '00000000-0000-4000-8000-0000000000b1', categoria_id: 'c2', nombre: 'Cerveza', descripcion: 'Lata 473 ml', precio: 4000, disponible: true, alcohol: true, orden: 1 },
  ],
}

// Respuesta de PostgREST: objeto si se pidió uno (single/maybeSingle), si no array.
function filas(route, datos) {
  const url = new URL(route.request().url())
  let lista = datos
  for (const [clave, valor] of url.searchParams) {
    if (['select', 'order', 'limit', 'offset'].includes(clave) || !valor.startsWith('eq.')) continue
    const esperado = valor.slice(3)
    lista = lista.filter((f) => String(f[clave]) === esperado)
  }
  const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
  return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? (lista[0] ?? null) : lista })
}

/** Locales, carta, rangos, pedidos y crear_pedido_local() simulados. */
export async function mockearPedidos(page, { locales = LOCALES, carta = CARTA, pedidos = [], crearPedido = null } = {}) {
  await page.route('**/rest/v1/locales**', (route) => filas(route, locales))
  await page.route('**/rest/v1/menu_categorias**', (route) => filas(route, carta.categorias.map((c) => ({ ...c, local_id: 'laboyita', activa: true }))))
  await page.route('**/rest/v1/menu_items**', (route) => filas(route, carta.items.map((i) => ({ ...i, local_id: 'laboyita' }))))
  await page.route('**/rest/v1/pedidos_locales**', (route) => filas(route, pedidos))
  await page.route('**/rest/v1/rpc/rangos_unidades', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', json: [{ tipo: 'carpa', maximo: 144 }, { tipo: 'sombrilla', maximo: 40 }] }),
  )
  if (crearPedido) await page.route('**/rest/v1/rpc/crear_pedido_local', crearPedido)
}

export const CUENTAS = {
  confirmado: {
    ok: true,
    vinculo: 'confirmado',
    email: 'cliente@example.com',
    cliente: {
      nombre: 'Mariana',
      apellido: 'Gómez',
      telefono: '+5492235765482',
      email: 'cliente@example.com',
      dni_cargado: true,
    },
    unidades_vigentes: [
      { tipo: 'carpa', numero: 19, tipo_alquiler: 'temporada', desde: '2026-12-01', hasta: '2027-03-15' },
    ],
    reservas_web: [],
  },
  ninguno: {
    ok: true,
    vinculo: 'ninguno',
    email: 'nuevo@example.com',
    nombre_google: 'Lucas Fernández',
  },
  pendiente: {
    ok: true,
    vinculo: 'pendiente',
    email: 'pendiente@example.com',
  },
}

// `flow`: flow guardado a restaurar (default: el del paso `paso` con la carpa
// 19 elegida; null = sin flow); `claveFlow`: dónde se siembra (v2 o v1);
// `unidades`: respuesta de disponibilidad_publica; `config`: la fila de
// config_reservas_publicas; `tarifa(body)`: precio que devuelve cotizar;
// `pedidos`: opciones de mockearPedidos (locales, carta, pedidos, crearPedido).
export async function prepararPagina(
  page,
  { cuenta, paso = 'confirmar', flow = flowGuardado(paso), claveFlow = CLAVE_FLOW, unidades = [UNIDAD], nombreGoogle, config = CONFIG, tarifa = () => 45000, pedidos: pedidosMock },
) {
  // Config con reservas activas y una tarifa, como el mock de la Fase 4B.
  // Config fija (no la real): con la sesión simulada supabase-js manda el JWT
  // falso y PostgREST rechaza la lectura, que quedaba en null.
  await page.route('**/rest/v1/config_reservas_publicas**', (route) => {
    const comoObjeto = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')
    return route.fulfill({ status: 200, contentType: 'application/json', json: comoObjeto ? config : [config] })
  })
  await page.route('**/rest/v1/rpc/cotizar', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tarifa(route.request().postDataJSON() ?? {})) }),
  )
  await page.route('**/rest/v1/rpc/disponibilidad_publica', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(unidades) }),
  )
  await page.route('**/rest/v1/rpc/mi_cuenta', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cuenta ?? null) }),
  )
  // Mi Prius lee locales y pedidos: nunca contra la base real desde un test.
  await mockearPedidos(page, pedidosMock ?? {})
  // El lead de form_abandonado ahora se dispara al tener sesión: no tiene que
  // llegar a la Edge Function real desde un test.
  await page.route('**/functions/v1/lead-reserva', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, lead_id: null }) }),
  )
  // Cualquier validación de token que intente auth-js.
  await page.route('**/auth/v1/user**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(sesionFalsa({ email: cuenta?.email ?? 'x@example.com', nombreGoogle: 'Test' }).user),
    }),
  )

  await page.addInitScript(
    ({ claveAuth, claveFlow, sesion, flow, marca }) => {
      if (sesion) window.localStorage.setItem(claveAuth, JSON.stringify(sesion))
      else window.localStorage.removeItem(claveAuth)
      // Una sola vez por llamada: si el test navega, la página ya guardó lo
      // suyo y no se pisa.
      if (window.sessionStorage.getItem(marca)) return
      window.sessionStorage.setItem(marca, '1')
      window.sessionStorage.removeItem('prius_reserva_v1')
      window.sessionStorage.removeItem('prius_reserva_v2')
      if (flow) window.sessionStorage.setItem(claveFlow, JSON.stringify(flow))
    },
    {
      claveAuth: CLAVE_AUTH,
      claveFlow,
      marca: `__flow_sembrado_${Math.random().toString(36).slice(2)}`,
      sesion: cuenta ? sesionFalsa({ email: cuenta.email, nombreGoogle: nombreGoogle ?? cuenta.nombre_google ?? 'Test' }) : null,
      flow,
    },
  )
}

// Toca una casilla del plano (CeldaClara) como lo haría el cliente.
// - Amplia (≥768): la casilla `compacta` es un <div> clickeable con el botón
//   adentro sin eventos de puntero: se clickea el div.
// - Compacta (mobile): el botón `tactil`. Si la casilla se ve chica, el
//   primer toque acerca ("Tocá de nuevo para elegir") y el segundo elige.
// `celda`: el data-celda ("carpa-19") o un locator ya armado.
export async function tocarCelda(page, celda) {
  const boton = typeof celda === 'string' ? page.locator(`[data-cuerpo-marco] [data-celda="${celda}"]`) : celda
  const amplia = page.viewportSize().width >= 768
  const objetivo = amplia ? boton.locator('xpath=..') : boton
  const estadoAntes = await boton.getAttribute('data-estado')
  await objetivo.click()
  if (amplia) return
  // ZoomPanPinch difiere el tap 260 ms (por si es doble) y anima el zoom.
  await page.waitForTimeout(700)
  if ((await boton.getAttribute('data-estado')) === estadoAntes) {
    await objetivo.click()
    await page.waitForTimeout(400)
  }
}

// Realtime simulado: el WebSocket de Supabase pasa por acá. Responde el join
// y el heartbeat, y `emitirCambio()` manda el Broadcast
// `disponibilidad`/`cambio` (protocolo Phoenix v2: [join_ref, ref, topic,
// event, payload]). `unido()`: si el canal ya se unió.
export async function simularRealtime(page) {
  let socket = null
  let topic = null
  let joinRef = null
  await page.routeWebSocket(/realtime\/v1\/websocket/, (ws) => {
    socket = ws
    ws.onMessage((crudo) => {
      if (typeof crudo !== 'string') return
      const [jr, ref, t, evento] = JSON.parse(crudo)
      if (evento === 'phx_join') {
        topic = t
        joinRef = jr
        ws.send(JSON.stringify([jr, ref, t, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]))
      } else if (evento === 'heartbeat' || evento === 'access_token') {
        ws.send(JSON.stringify([jr, ref, t, 'phx_reply', { status: 'ok', response: {} }]))
      }
    })
  })
  return {
    unido: () => !!topic,
    emitirCambio: () =>
      socket?.send(JSON.stringify([joinRef, null, topic, 'broadcast', { type: 'broadcast', event: 'cambio', payload: {} }])),
  }
}

// La consulta de siempre: el cotizador en su Paso 2 de datos. El contexto
// (motivo, fechas, personas) va en el mensaje, que está en el Paso 3.
export async function mensajeDeConsulta(page) {
  await expect(page.locator('input[name="nombre"]')).toBeVisible()
  await page.locator('input[name="nombre"]').fill('Test')
  await page.locator('input[name="telefono"]').fill('+54 223 576 5482')
  await page.locator('input[name="email"]').fill('test@example.com')
  await page.locator('#contacto').getByRole('button', { name: /Siguiente/i }).click()
  return page.locator('textarea[name="mensaje"]')
}


// ── /reservar sin scroll (12/2026) ─────────────────────────────────────────
// Matriz de pantallas: ningún paso scrollea la página.
export const PANTALLAS = [
  [1280, 600], [1288, 693], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440],
  [768, 1024], [1024, 768],
  [360, 640], [375, 667], [390, 844], [412, 915],
  [844, 390],
]
// Por debajo de 360px de alto: la card puede scrollear por dentro, la página no.
export const PANTALLAS_PISO = [[568, 320], [844, 340]]

/**
 * La página no scrollea, el botón principal está entero en la pantalla y se
 * puede tocar sin mover nada, y ningún texto visible queda por debajo de 11px
 * (salvo el plano, que es copia exacta del CRM y se agranda con zoom).
 * Devuelve qué contenedores scrollean por dentro (para el reporte).
 */
/**
 * /reservar en una sola página (LayoutReservar): la card única está, desde
 * 768px con la foto de fondo y el mismo ancho en todos los pasos
 * (min(1120px, 100% − 48px)); el navbar, si se ve, en su estado oscuro.
 */
export async function verificarShellReservar(page) {
  const shell = await page.evaluate(() => {
    const hoja = document.querySelector('[data-hoja-reservar]')
    const fondo = document.querySelector('.rv-fondo')
    const nav = [...document.querySelectorAll('[data-navbar]')].find((h) => getComputedStyle(h).display !== 'none')
    return {
      hoja: hoja ? hoja.getBoundingClientRect().width : null,
      vw: document.documentElement.clientWidth,
      fondo: !!fondo && getComputedStyle(fondo).display !== 'none' && fondo.getBoundingClientRect().height > 0,
      nav: nav ? getComputedStyle(nav.firstElementChild).backgroundColor : null,
    }
  })
  expect(shell.hoja, 'la card única de /reservar').not.toBeNull()
  if (shell.vw >= 768) {
    expect(shell.fondo, 'la foto de fondo').toBe(true)
    expect(Math.abs(shell.hoja - Math.min(1120, shell.vw - 48)), 'la card, del mismo ancho en todos los pasos').toBeLessThanOrEqual(1)
  }
  if (shell.nav) expect(shell.nav, 'el navbar en su estado oscuro').toBe('rgba(16, 26, 34, 0.85)')
}

export async function verificarSinScroll(page, boton, { piso = false } = {}) {
  const medida = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight,
    sw: document.documentElement.scrollWidth,
    ih: window.innerHeight,
    iw: window.innerWidth,
  }))
  expect(medida.sh, 'la página no scrollea en vertical').toBeLessThanOrEqual(medida.ih)
  await verificarShellReservar(page)
  expect(medida.sw, 'ni en horizontal').toBeLessThanOrEqual(medida.iw)
  await expect(boton).toBeInViewport({ ratio: 1 })
  const tocable = await boton.evaluate((el) => {
    const b = el.getBoundingClientRect()
    const arriba = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    return !!arriba && el.contains(arriba)
  })
  expect(tocable, 'el botón principal se toca sin scrollear').toBe(true)
  if (!piso) {
    const chicos = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => {
          if (el.closest('[data-cuerpo-marco]') && !el.closest('[data-leyenda-plano]')) return false
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false
          const r = el.getBoundingClientRect()
          if (r.width <= 1 || r.height <= 1 || r.bottom < 0 || r.top > window.innerHeight) return false
          const cs = getComputedStyle(el)
          if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false
          return parseFloat(cs.fontSize) < 11
        })
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}: "${el.textContent.trim().slice(0, 24)}" ${getComputedStyle(el).fontSize}`),
    )
    expect(chicos, 'ningún texto por debajo de 11px').toEqual([])
  }
  return page.evaluate(() =>
    [...document.querySelectorAll('.rv-fechas, .rv-panel, .rv-pago > .rv-seccion, .rv-listo')]
      .filter((el) => el.scrollHeight > el.clientHeight + 1)
      .map((el) => el.className.split(' ').find((c) => c.startsWith('rv-')) ?? el.className),
  )
}
