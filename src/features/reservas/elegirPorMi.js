// "Elegí por mí" (Paso 2 de /reservar). Decisión de Balta: el orden del plano.
// Toma la primera unidad libre del tipo elegido en el orden de
// disponibilidad_publica (fila ascendente, orden ascendente, nulls al final;
// se reordena acá para no depender del orden de llegada) y, si el grupo
// necesita dos, la segunda sale de buscarVecina (vecina.js), la misma regla
// que cuando el cliente toca una casilla.
import { buscarVecina } from './vecina'

function ascNullsLast(a, b) {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  return a - b
}

export function ordenDelPlano(a, b) {
  return ascNullsLast(a.fila, b.fila) || ascNullsLast(a.orden, b.orden)
}

/**
 * @returns {{ principal, sugerida } | { error: 'sin_lugar' | 'grupo_grande' | 'sin_vecina', principal? }}
 */
export function elegirPorMi({ unidades, tipo, personas, maxUnidades }) {
  const libres = (unidades ?? []).filter((u) => u.unidad_id && u.tipo === tipo && !u.bloqueada).sort(ordenDelPlano)
  if (libres.length === 0) return { error: 'sin_lugar' }
  const principal = libres[0]
  const necesarias = Math.ceil(personas / (principal.capacidad || 1))
  if (necesarias > maxUnidades) return { error: 'grupo_grande', principal }
  if (necesarias <= 1) return { principal, sugerida: null }
  const vecina = buscarVecina(principal, unidades)
  if (!vecina) return { error: 'sin_vecina', principal }
  return { principal, sugerida: vecina.unidad }
}
