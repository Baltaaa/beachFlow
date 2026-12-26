// Caché stale-while-revalidate en localStorage: se muestra lo guardado al
// instante y se refresca en segundo plano.
export function leerCache(clave) {
  try {
    const c = JSON.parse(window.localStorage.getItem(clave) ?? 'null')
    return c && 'datos' in c ? c.datos : null
  } catch {
    return null
  }
}

export function guardarCache(clave, datos) {
  try {
    window.localStorage.setItem(clave, JSON.stringify({ guardado: Date.now(), datos }))
  } catch {
    // storage lleno o bloqueado
  }
}
