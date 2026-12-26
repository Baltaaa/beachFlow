// La config de reservas públicas sale del mismo store que el interruptor de
// "Próximamente" (useReservasOnline): un solo pedido por página.
import { useConfigCompartida } from './useReservasOnline'

export function useConfigReservas() {
  const { config, cargando, error } = useConfigCompartida()
  return { config, cargando, error }
}
