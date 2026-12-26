// Simulador del pago online con Mercado Pago (VITE_PAGO_ONLINE_MODO=simulado).
//
// Es una maqueta: NO cobra, NO llama a Mercado Pago ni a ninguna red y NO
// guarda ninguna reserva (el preview usa la misma base que el CRM: una
// reserva "pagada" bloquearía lugares reales y sería un pago falso en Caja).
// Devuelve los mismos estados y detalles que Mercado Pago en su entorno de
// prueba, donde el nombre del titular de la tarjeta de prueba define el
// resultado (APRO, CONT, OTHE, FUND, SECU, CALL).

export const DEMORA_MS = 2000

export const MEDIOS = ['credit_card', 'debit_card', 'account_money']
export const CUOTAS = [1, 3, 6]

// Código de prueba → { estado, detalle } (status / status_detail de MP).
export const ESCENARIOS = {
  APRO: { estado: 'approved', detalle: 'accredited' },
  CONT: { estado: 'in_process', detalle: 'pending_contingency' },
  OTHE: { estado: 'rejected', detalle: 'cc_rejected_other_reason' },
  FUND: { estado: 'rejected', detalle: 'cc_rejected_insufficient_amount' },
  SECU: { estado: 'rejected', detalle: 'cc_rejected_bad_filled_security_code' },
  CALL: { estado: 'rejected', detalle: 'cc_rejected_call_for_authorize' },
}

/** Con dinero en cuenta solo hay aprobado y rechazado general. */
export function escenariosPara(medio) {
  if (medio === 'account_money') return ['APRO', 'OTHE']
  if (MEDIOS.includes(medio)) return Object.keys(ESCENARIOS)
  return []
}

function nuevoId() {
  const azar = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `SIM-${Date.now().toString(36).toUpperCase()}${azar}`
}

/**
 * La respuesta, sin esperar (función pura salvo el id). Tira `datos_invalidos`
 * si falta algo o el escenario no corresponde al medio.
 */
export function resolverPago({ monto, medio, cuotas = 1, escenario }, generarId = nuevoId) {
  if (!(monto > 0)) throw new Error('datos_invalidos')
  if (!escenariosPara(medio).includes(escenario)) throw new Error('datos_invalidos')
  if (medio === 'credit_card' && !CUOTAS.includes(cuotas)) throw new Error('datos_invalidos')
  const { estado, detalle } = ESCENARIOS[escenario]
  return { id: generarId(), estado, detalle }
}

/** Misma interfaz que mercadoPago.js: resuelve después de `demoraMs`. */
export function iniciarPago(datos, { demoraMs = DEMORA_MS } = {}) {
  return new Promise((resolve, reject) => {
    let respuesta
    try {
      respuesta = resolverPago(datos)
    } catch (error) {
      reject(error)
      return
    }
    setTimeout(() => resolve(respuesta), demoraMs)
  })
}

/** status de Mercado Pago → estado interno de la pantalla. */
export function estadoInterno(respuesta) {
  switch (respuesta?.estado) {
    case 'approved':
      return 'aprobado'
    case 'in_process':
    case 'pending':
      return 'pendiente'
    default:
      return 'rechazado'
  }
}
