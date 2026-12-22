// Interruptor de reservas online: la ÚNICA fuente es
// config_reservas_publicas.activo (priusApp). Un solo pedido por carga de la
// página, compartido por /reservar y por todos los CTA (RESERVÁ del navbar,
// "Reservá" de Mi Prius, "Carpas & Sombrillas" del cotizador, "Reservar
// ahora" y "Reservar" de la tarjeta del QR). Sin variable de entorno.
import { useSyncExternalStore } from 'react'
import { obtenerConfigReservas } from './api'
import { supabaseConfigurado } from '../../lib/supabase'

let estado = { config: null, cargando: supabaseConfigurado, error: null }
const oyentes = new Set()
let pedido = null

function actualizar(parcial) {
  estado = { ...estado, ...parcial }
  oyentes.forEach((avisar) => avisar())
}

function cargar() {
  if (pedido || !supabaseConfigurado) return
  pedido = obtenerConfigReservas()
    .then((config) => actualizar({ config, cargando: false, error: null }))
    .catch((error) => actualizar({ config: null, cargando: false, error }))
}

function suscribir(avisar) {
  oyentes.add(avisar)
  cargar()
  return () => oyentes.delete(avisar)
}

const leer = () => estado

/** { config, cargando, error } de config_reservas_publicas (compartido). */
export function useConfigCompartida() {
  return useSyncExternalStore(suscribir, leer, leer)
}

/**
 * activo: true | false | null (todavía no se sabe o no se pudo leer).
 * Los CTA muestran "Próximamente" solo con activo === false.
 */
export function useReservasOnline() {
  const { config, cargando, error } = useConfigCompartida()
  let activo = null
  if (!supabaseConfigurado) activo = false
  else if (config) activo = config.activo !== false
  return { activo, cargando, error }
}
