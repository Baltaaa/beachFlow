// Unidad elegida por el cliente: { tipo: 'carpa' | 'sombrilla', numero }.
// Rangos reales de rangos_unidades() (fallback: carpas 1–144, sombrillas 1–40).

export const RANGOS_DEFAULT = { carpa: 144, sombrilla: 40 }
export const TIPOS_UNIDAD = [
  { id: 'carpa', label: 'Carpa' },
  { id: 'sombrilla', label: 'Sombrilla' },
]

/** null si es válida; si no, el texto del error. `opcional`: vacía también vale. */
export function errorUnidad(unidad, rangos = RANGOS_DEFAULT, { opcional = false } = {}) {
  const tipo = unidad?.tipo ?? null
  const texto = String(unidad?.numero ?? '').trim()
  if (!texto) {
    if (opcional) return null
    return tipo ? 'Ingresá el número.' : 'Elegí carpa o sombrilla y su número.'
  }
  if (!tipo) return 'Elegí carpa o sombrilla.'
  const max = rangos?.[tipo] ?? RANGOS_DEFAULT[tipo]
  if (!/^\d{1,4}$/.test(texto)) return 'Ingresá solo el número.'
  const n = Number(texto)
  if (n < 1 || n > max) return `Las ${tipo === 'carpa' ? 'carpas' : 'sombrillas'} van del 1 al ${max}.`
  return null
}

/** "Carpa 107" */
export function etiquetaUnidad(unidad) {
  if (!unidad?.tipo || !unidad?.numero) return ''
  return `${unidad.tipo === 'carpa' ? 'Carpa' : 'Sombrilla'} ${Number(unidad.numero)}`
}
