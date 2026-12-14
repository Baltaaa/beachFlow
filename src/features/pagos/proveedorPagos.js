// Proveedor del pago online, según VITE_PAGO_ONLINE_MODO:
//   off        (o sin cargar) → no hay pago online: el flujo es el de siempre.
//   simulado   → simulador.js (maqueta; no cobra ni guarda nada).
//   mercadopago → mercadoPago.js (esqueleto; ver docs/pagos-mercadopago.md).
//
// Interfaz única, la misma para las dos implementaciones:
//   iniciarPago({ monto, concepto, referencia, medio, cuotas, escenario })
//     → Promise<{ id, estado, detalle }>
//   estadoInterno(respuesta) → 'aprobado' | 'pendiente' | 'rechazado'
import * as simulador from './simulador'
import * as mercadoPago from './mercadoPago'

const MODOS = ['off', 'simulado', 'mercadopago']

export function leerModo(valor) {
  const modo = String(valor ?? 'off').trim().toLowerCase()
  return MODOS.includes(modo) ? modo : 'off'
}

export const MODO_PAGO_ONLINE = leerModo(import.meta.env.VITE_PAGO_ONLINE_MODO)

// Hoy solo el simulador tiene pantallas: con 'mercadopago' la opción no se
// ofrece hasta que exista el backend de priusApp.
export const pagoOnlineSimulado = MODO_PAGO_ONLINE === 'simulado'

export function implementacion(modo = MODO_PAGO_ONLINE) {
  if (modo === 'simulado') return simulador
  if (modo === 'mercadopago') return mercadoPago
  return null
}

export function iniciarPago(datos) {
  const impl = implementacion()
  if (!impl) return Promise.reject(new Error('pago_online_apagado'))
  return impl.iniciarPago(datos)
}

export function estadoInterno(respuesta) {
  const impl = implementacion()
  if (!impl) throw new Error('pago_online_apagado')
  return impl.estadoInterno(respuesta)
}
