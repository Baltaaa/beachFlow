// Qué hacer con la respuesta de crearPedidoLocal() según cómo recibe el local
// (locales.recibe_por): 'whatsapp' (se abre WhatsApp con el mensaje armado) o
// 'pantalla' (el pedido le llega a la pantalla del local; no hay WhatsApp).
import { armarMensajePedido, urlWhatsapp } from './mensaje'

export const MENSAJES_ERROR = {
  LOCAL_INACTIVO: 'Este local todavía no toma pedidos por acá. Próximamente.',
  LOCAL_CERRADO: 'El local está cerrado en este momento.',
  UNIDAD_INVALIDA: 'Revisá el número de carpa o sombrilla.',
  DATOS_INVALIDOS: 'Revisá nombre, apellido, forma de pago y nota.',
  ITEM_INVALIDO: 'Uno de los productos ya no está disponible.',
  LIMITE_PEDIDOS: 'Ya se hicieron varios pedidos desde esta unidad. Esperá unos minutos y probá de nuevo.',
  PANTALLA_DESCONECTADA: 'El local no está recibiendo pedidos online en este momento. Podés pedir en la barra.',
}
export const ERROR_SERVIDOR = 'No pudimos generar el pedido. Probá de nuevo en un momento.'
export const ERROR_RED_PANTALLA = 'No pudimos enviar el pedido. Revisá tu conexión y probá de nuevo.'

/** El local recibe los pedidos en su pantalla (no por WhatsApp). */
export function recibePorPantalla(local) {
  return local?.recibe_por === 'pantalla'
}

export function textoBotonEnviar(local) {
  return recibePorPantalla(local) ? 'Enviar pedido' : 'Enviar pedido por WhatsApp'
}

/**
 * `res`: lo que devuelve crearPedidoLocal(). `pedido`: lo que armó el cliente
 * ({ persona: {nombre, apellido}, unidadLabel, lineas, total, formaPago, nota }).
 * Devuelve una de:
 *   { tipo: 'error', mensaje }         — se muestra en el checkout; el carrito queda como estaba
 *   { tipo: 'pantalla', confirmacion } — pedido enviado a la pantalla del local
 *   { tipo: 'whatsapp', confirmacion, sinCodigo } — se abre confirmacion.url (wa.me)
 */
export function resolverEnvio(res, { local, persona, unidadLabel, lineas, total, formaPago, nota }) {
  if (res.tipo === 'negocio') {
    const mensaje = res.error === 'ITEM_INVALIDO' && res.item ? `"${res.item}" ya no está disponible. Sacalo del pedido.` : res.mensaje || MENSAJES_ERROR[res.error] || MENSAJES_ERROR.DATOS_INVALIDOS
    return { tipo: 'error', mensaje }
  }
  if (res.tipo === 'error') return { tipo: 'error', mensaje: ERROR_SERVIDOR }

  if (res.tipo === 'ok') {
    const p = res.pedido
    // La RPC dice cómo recibe el local; si no viniera, vale lo que dice la carta.
    if ((p.recibe_por ?? local.recibe_por) === 'pantalla') {
      return {
        tipo: 'pantalla',
        confirmacion: {
          recibePor: 'pantalla',
          codigo: p.codigo,
          unidadLabel: p.unidad_label,
          items: (p.items ?? []).map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, subtotal: i.subtotal })),
          total: p.total,
          formaPago: p.forma_pago,
          nota: p.nota ?? null,
        },
      }
    }
    const mensaje = armarMensajePedido({
      local,
      codigo: p.codigo,
      unidadLabel: p.unidad_label,
      ...persona,
      items: p.items,
      total: p.total,
      formaPago: p.forma_pago,
      nota: p.nota,
    })
    return { tipo: 'whatsapp', sinCodigo: false, confirmacion: { codigo: p.codigo, url: urlWhatsapp(p.whatsapp, mensaje) } }
  }

  // Sin respuesta del servidor (red).
  if (recibePorPantalla(local)) return { tipo: 'error', mensaje: ERROR_RED_PANTALLA }
  // WhatsApp igual, con los precios de la carta y sin código.
  const mensaje = armarMensajePedido({ local, codigo: null, unidadLabel, ...persona, items: lineas, total, formaPago, nota })
  return { tipo: 'whatsapp', sinCodigo: true, confirmacion: { codigo: null, url: urlWhatsapp(local.whatsapp, mensaje) } }
}
