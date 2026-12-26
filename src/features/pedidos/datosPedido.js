// Datos del que pide, guardados en este dispositivo (localStorage
// `prius_datos_pedido`): { nombre, apellido, unidad: { tipo, numero, fecha } }.
// La unidad solo se precarga si es de HOY (mañana puede estar en otra).

export const CLAVE_DATOS_PEDIDO = 'prius_datos_pedido'

export function leerDatosPedido() {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE_DATOS_PEDIDO) ?? 'null')
    return d && typeof d === 'object' ? d : null
  } catch {
    return null
  }
}

export function guardarDatosPedido({ nombre, apellido, unidad }, hoyISO) {
  try {
    window.localStorage.setItem(
      CLAVE_DATOS_PEDIDO,
      JSON.stringify({
        nombre: nombre ?? '',
        apellido: apellido ?? '',
        unidad: unidad?.tipo && unidad?.numero ? { tipo: unidad.tipo, numero: Number(unidad.numero), fecha: hoyISO } : null,
      }),
    )
  } catch {
    // sin storage: no se recuerda
  }
}

/** La unidad guardada, solo si se guardó hoy. */
export function unidadGuardadaDeHoy(guardado, hoyISO) {
  const u = guardado?.unidad
  if (!u || u.fecha !== hoyISO || !u.tipo || !u.numero) return null
  return { tipo: u.tipo, numero: u.numero }
}

/** Nombre y apellido de Google: given_name/family_name o, si no, el full_name partido. */
export function nombreDeGoogle(sesion, cuenta) {
  const meta = sesion?.user?.user_metadata ?? {}
  if (meta.given_name) return { nombre: meta.given_name, apellido: meta.family_name ?? '' }
  const partes = (meta.full_name || meta.name || cuenta?.nombre_google || '').trim().split(/\s+/).filter(Boolean)
  return { nombre: partes[0] ?? '', apellido: partes.slice(1).join(' ') }
}

/** Unidades (carpa/sombrilla) vigentes HOY de mi_cuenta(), sin repetir. */
export function unidadesVigentesHoy(cuenta, hoyISO) {
  if (cuenta?.vinculo !== 'confirmado') return []
  const vistas = new Set()
  return (cuenta.unidades_vigentes ?? [])
    .filter((u) => (u.tipo === 'carpa' || u.tipo === 'sombrilla') && u.desde <= hoyISO && hoyISO <= u.hasta)
    .filter((u) => {
      const k = `${u.tipo}:${u.numero}`
      if (vistas.has(k)) return false
      vistas.add(k)
      return true
    })
    .map((u) => ({ tipo: u.tipo, numero: u.numero }))
}

/**
 * Precarga del checkout:
 *  - Sesión con vínculo confirmado: nombre y apellido del cliente; la unidad de
 *    hoy de unidades_vigentes (si hay más de una, `opciones` para elegir).
 *  - Sesión sin vínculo o pendiente: nombre y apellido de Google; unidad vacía.
 *  - Sin sesión: lo guardado en este dispositivo; la unidad solo si es de hoy.
 */
export function precargaPedido({ sesion, cuenta, guardado, hoyISO }) {
  if (sesion && cuenta?.vinculo === 'confirmado' && cuenta.cliente) {
    const opciones = unidadesVigentesHoy(cuenta, hoyISO)
    return {
      nombre: cuenta.cliente.nombre ?? '',
      apellido: cuenta.cliente.apellido ?? '',
      unidad: opciones.length === 1 ? opciones[0] : null,
      opciones: opciones.length > 1 ? opciones : [],
    }
  }
  if (sesion) {
    return { ...nombreDeGoogle(sesion, cuenta), unidad: null, opciones: [] }
  }
  return {
    nombre: guardado?.nombre ?? '',
    apellido: guardado?.apellido ?? '',
    unidad: unidadGuardadaDeHoy(guardado, hoyISO),
    opciones: [],
  }
}
