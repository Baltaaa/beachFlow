// Estado de un local (abierto / cerrado / próximamente) con la hora de
// Argentina. Misma regla que crear_pedido_local(): sin abre/cierra no hay
// restricción, y si cierra < abre el horario cruza la medianoche. El servidor
// valida igual; esto es solo para mostrar.

const HORA_AR = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** "HH:MM" en Argentina. */
export function horaArgentina(ahora = new Date()) {
  const partes = Object.fromEntries(HORA_AR.formatToParts(ahora).map((p) => [p.type, p.value]))
  return `${partes.hour}:${partes.minute}`
}

const hhmm = (t) => (t ?? '').slice(0, 5)

/** "09:00" → "9:00" */
export function horaLegible(t) {
  return hhmm(t).replace(/^0(\d)/, '$1')
}

/**
 * { estado: 'proximamente' } si el local no toma pedidos (inactivo, o recibe
 * por WhatsApp y no tiene número; si recibe por pantalla no le hace falta);
 * { estado: 'abierto', cierra } o { estado: 'cerrado', abre, mensaje }.
 */
export function estadoLocal(local, ahora = new Date()) {
  if (!local || !local.activo || (local.recibe_por !== 'pantalla' && !local.whatsapp)) return { estado: 'proximamente' }
  const abre = hhmm(local.abre)
  const cierra = hhmm(local.cierra)
  if (!abre || !cierra || abre === cierra) return { estado: 'abierto', cierra: null }
  const t = horaArgentina(ahora)
  const abierto = abre < cierra ? t >= abre && t < cierra : t >= abre || t < cierra
  return abierto ? { estado: 'abierto', cierra } : { estado: 'cerrado', abre, mensaje: local.mensaje_cerrado ?? null }
}

/** "Abierto" · "Abre a las 9:00" · "Próximamente" */
export function textoEstadoLocal(estado) {
  if (estado?.estado === 'abierto') return 'Abierto'
  if (estado?.estado === 'cerrado') return `Abre a las ${horaLegible(estado.abre)}`
  return 'Próximamente'
}
