// Carrito de un local: { [item_id]: cantidad }. Se guarda en localStorage por
// local, así sobrevive al login con Google y a un refresh.

export const MAX_POR_ITEM = 20
export const MAX_LINEAS = 30

export const claveCarrito = (localId) => `prius_carrito_${localId}`

export function cambiarCantidad(carrito, itemId, delta) {
  const actual = carrito[itemId] ?? 0
  const lineas = Object.keys(carrito).length
  if (delta > 0 && actual === 0 && lineas >= MAX_LINEAS) return carrito
  const nueva = Math.max(0, Math.min(MAX_POR_ITEM, actual + delta))
  const siguiente = { ...carrito }
  if (nueva === 0) delete siguiente[itemId]
  else siguiente[itemId] = nueva
  return siguiente
}

/** Líneas del carrito con los datos del ítem, en el orden de la carta. Descarta lo que ya no está disponible. */
export function lineasCarrito(carrito, items) {
  return (items ?? [])
    .filter((i) => carrito[i.id] > 0 && i.disponible)
    .map((i) => ({ id: i.id, nombre: i.nombre, precio: Number(i.precio), cantidad: carrito[i.id], subtotal: Number(i.precio) * carrito[i.id], alcohol: !!i.alcohol }))
}

export const cantidadItems = (lineas) => lineas.reduce((s, l) => s + l.cantidad, 0)
export const totalLineas = (lineas) => lineas.reduce((s, l) => s + l.subtotal, 0)

export function leerCarrito(localId) {
  try {
    const crudo = JSON.parse(window.localStorage.getItem(claveCarrito(localId)) ?? '{}')
    if (!crudo || typeof crudo !== 'object') return {}
    return Object.fromEntries(
      Object.entries(crudo).filter(([, c]) => Number.isInteger(c) && c > 0 && c <= MAX_POR_ITEM),
    )
  } catch {
    return {}
  }
}

export function guardarCarrito(localId, carrito) {
  try {
    if (Object.keys(carrito).length === 0) window.localStorage.removeItem(claveCarrito(localId))
    else window.localStorage.setItem(claveCarrito(localId), JSON.stringify(carrito))
  } catch {
    // storage lleno o bloqueado: el carrito vive solo en memoria
  }
}
