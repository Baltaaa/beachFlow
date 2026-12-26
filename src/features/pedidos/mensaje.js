import { precioTexto } from './formato'

// Nombre corto para el título del mensaje ("*PEDIDO LA BOYITA*"); si un local
// no está acá, se usa su nombre completo.
export const NOMBRE_CORTO = { laboyita: 'La Boyita', mercadoplaya: 'Mercado Playa' }

export const FORMA_PAGO_LABEL = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  mercadopago: 'Mercado Pago',
}

export function nombreCortoLocal(local) {
  return NOMBRE_CORTO[local?.id] ?? local?.nombre ?? ''
}

/**
 * Mensaje EXACTO del pedido (sin emojis). Sin `codigo` (error de red) el
 * título va sin "· #código". Sin nota, la línea "Nota:" no va.
 * `items`: [{ nombre, cantidad, subtotal }]; precios y total devueltos por la
 * RPC (o calculados localmente solo si falló la red).
 */
export function armarMensajePedido({ local, codigo, unidadLabel, nombre, apellido, items, total, formaPago, nota }) {
  const lineas = [
    `*PEDIDO ${nombreCortoLocal(local).toUpperCase()}*${codigo ? ` · #${codigo}` : ''}`,
    `*${(unidadLabel ?? '').toUpperCase()}*`,
    `${nombre ?? ''} ${apellido ?? ''}`.trim(),
    '',
    ...(items ?? []).map((i) => `${i.cantidad} x ${i.nombre} — ${precioTexto(i.subtotal)}`),
    '',
    `*Total: ${precioTexto(total)}*`,
    `Pago: ${FORMA_PAGO_LABEL[formaPago] ?? formaPago}`,
  ]
  if (nota && nota.trim()) lineas.push(`Nota: ${nota.trim()}`)
  lineas.push('', 'Enviado desde priusplayagrande.com.ar')
  return lineas.join('\n')
}

export function urlWhatsapp(numero, mensaje) {
  return 'https://wa.me/' + numero + '?text=' + encodeURIComponent(mensaje)
}
