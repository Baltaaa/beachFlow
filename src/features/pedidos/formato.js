// Precios: siempre con este formato (es-AR, sin decimales). Intl separa el
// signo con un espacio duro (U+00A0); para el texto de WhatsApp se usa un
// espacio común.
const PESOS = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/** Para pantalla: "$ 7.000" (con espacio duro). */
export function precio(n) {
  return PESOS.format(Number(n) || 0)
}

/** Para texto plano (WhatsApp): "$ 7.000" con espacio común. */
export function precioTexto(n) {
  return precio(n).replace(/\u00a0/g, ' ')
}
