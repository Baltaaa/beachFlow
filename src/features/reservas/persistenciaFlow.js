// Persistencia del flujo de reserva (/reservar, 12/2026).
// El login con Google saca al cliente de la página y lo trae de vuelta con
// una recarga completa: sin esto se pierde todo lo que cargó. Desde
// /reservar además se guarda en cada cambio (sessionStorage es de la
// pestaña), así un refresh no tira las fechas ni el lugar. Clave única y
// versionada; todo con try/catch porque sessionStorage tira en modo privado
// de algunos browsers y con cookies de terceros bloqueadas.

export const CLAVE_FLOW = 'prius_reserva_v2'
// La del flujo viejo (overlay de 6 pasos). Si un cliente salió a Google antes
// del deploy, al volver se migra a v2 y se borra.
export const CLAVE_FLOW_V1 = 'prius_reserva_v1'
export const PARAM_CONTINUAR = 'reserva'
export const VALOR_CONTINUAR = 'continuar'
export const PASOS_FLOW = ['fechas', 'lugar', 'confirmar']
export const METODO_PAGO_ONLINE = 'pago_online'

// Un ida y vuelta por Google son segundos. Más de una hora es un flow
// abandonado: mejor arrancar limpio que revivir fechas viejas.
const TTL_MS = 60 * 60 * 1000

// Paso numérico del flujo viejo → paso de /reservar.
const PASO_V1 = { 2: 'fechas', 3: 'lugar', 4: 'confirmar', 5: 'confirmar' }

// Qué se guarda: todo el estado del flow menos `resultado` (una reserva ya
// creada no se restaura nunca) y menos los avisos efímeros.
function serializable(state, paso) {
  return {
    // El checkout simulado (/reservar/pago) vuelve a Confirmar al recargar.
    paso: PASOS_FLOW.includes(paso) ? paso : paso === 'pago' ? 'confirmar' : 'fechas',
    fechas: state.fechas,
    personas: state.personas,
    tipo: state.tipo ?? state.unidades?.principal?.tipo ?? null,
    unidades: state.unidades,
    datos: state.datos,
    leadId: state.leadId,
    // El pago online simulado no se guarda: al recargar se elige de nuevo.
    metodoPago: state.metodoPago === METODO_PAGO_ONLINE ? null : state.metodoPago,
    aceptaCondiciones: state.aceptaCondiciones,
    estado: state.estado,
    motivoConsulta: state.motivoConsulta,
  }
}

export function guardarFlow(state, paso = state?.paso) {
  try {
    sessionStorage.setItem(
      CLAVE_FLOW,
      JSON.stringify({ v: 2, guardadoEn: Date.now(), state: serializable(state, paso) }),
    )
    return true
  } catch {
    // Sin sessionStorage el login igual funciona: el cliente vuelve a
    // /reservar desde cero en vez de a Confirmar.
    return false
  }
}

function leerClave(clave, version) {
  const crudo = sessionStorage.getItem(clave)
  if (!crudo) return null
  const guardado = JSON.parse(crudo)
  if (guardado?.v !== version || !guardado.state) return null
  if (Date.now() - (guardado.guardadoEn ?? 0) > TTL_MS) {
    sessionStorage.removeItem(clave)
    return null
  }
  return guardado
}

/** v1 (paso 2..5 del overlay) → v2. Mismos campos; `tipo` sale de la unidad elegida. */
export function migrarV1(stateV1) {
  return serializable({ ...stateV1, tipo: stateV1.unidades?.principal?.tipo ?? null }, PASO_V1[stateV1.paso] ?? 'fechas')
}

export function leerFlow() {
  try {
    const v2 = leerClave(CLAVE_FLOW, 2)
    if (v2) return v2.state
    const v1 = leerClave(CLAVE_FLOW_V1, 1)
    if (!v1) return null
    const migrado = migrarV1(v1.state)
    sessionStorage.removeItem(CLAVE_FLOW_V1)
    sessionStorage.setItem(CLAVE_FLOW, JSON.stringify({ v: 2, guardadoEn: v1.guardadoEn, state: migrado }))
    return migrado
  } catch {
    return null
  }
}

export function limpiarFlow() {
  try {
    sessionStorage.removeItem(CLAVE_FLOW)
    sessionStorage.removeItem(CLAVE_FLOW_V1)
  } catch {
    // nada que hacer
  }
}

// Parámetros con los que Supabase/Google devuelven un login fallido. Llegan
// duplicados en la query y en el fragmento: ?error=...&error_code=...#error=...
const PARAMS_ERROR_OAUTH = ['error', 'error_code', 'error_description']

/**
 * ¿La vuelta de Google trajo un error? Lee query y hash (el que tenga datos).
 * Devuelve { error, codigo, descripcion } o null.
 */
export function leerErrorOAuth() {
  try {
    const query = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const leer = (clave) => query.get(clave) || hash.get(clave) || null
    const error = leer('error')
    const codigo = leer('error_code')
    const descripcion = leer('error_description')
    if (!error && !codigo && !descripcion) return null
    return { error, codigo, descripcion }
  } catch {
    return null
  }
}

/**
 * ¿La URL actual es la vuelta de un login de Google con un flow guardado?
 * Cuenta también un error de OAuth sin ?reserva=continuar: si Supabase no
 * respetó el redirectTo, el flow guardado igual se tiene que restaurar.
 */
export function hayQueContinuar() {
  try {
    const params = new URLSearchParams(window.location.search)
    const esRetorno = params.get(PARAM_CONTINUAR) === VALOR_CONTINUAR || leerErrorOAuth() !== null
    return esRetorno && leerFlow() !== null
  } catch {
    return false
  }
}

/**
 * Saca de la URL todo lo que dejó la vuelta de Google (?reserva=continuar,
 * error, error_code, error_description y el fragmento con el error) sin
 * recargar ni ensuciar el historial. Así un refresh no reabre el flujo ni
 * repite el mensaje de error.
 */
export function limpiarUrlRetorno() {
  try {
    const url = new URL(window.location.href)
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
    const hashConError = PARAMS_ERROR_OAUTH.some((clave) => hash.has(clave))
    const queryConRetorno = [PARAM_CONTINUAR, ...PARAMS_ERROR_OAUTH].some((clave) =>
      url.searchParams.has(clave),
    )
    if (!hashConError && !queryConRetorno) return
    for (const clave of [PARAM_CONTINUAR, ...PARAMS_ERROR_OAUTH]) url.searchParams.delete(clave)
    const query = url.searchParams.toString()
    const fragmento = hashConError ? '' : url.hash
    window.history.replaceState({}, '', `${url.pathname}${query ? `?${query}` : ''}${fragmento}`)
  } catch {
    // nada que hacer
  }
}

/** URL a la que Google tiene que devolver al cliente que está reservando. */
export function urlDeRetorno() {
  return `${window.location.origin}/reservar/confirmar?${PARAM_CONTINUAR}=${VALOR_CONTINUAR}`
}
