import { estadoLocal } from '../../features/pedidos/horario'

export const FUDO_CARTA = 'https://menu.fu.do/mercadoplaya/qr-menu'
export const INSTAGRAM_MERCADO = 'https://www.instagram.com/mercado.playa/'
// "Mercado Playa · Prius + Barrabrava": oculto hasta que confirmen cómo quieren aparecer.
export const MOSTRAR_FIRMA_SOCIOS = false

/**
 * A dónde lleva "Ver la carta": el pedido desde Mi Prius si Mercado Playa ya
 * toma pedidos (activo y con WhatsApp); si no, su carta de Fu.do en otra
 * pestaña. Lee los locales de la misma consulta compartida de Mi Prius.
 */
export function destinoCarta(locales) {
  const local = locales?.find((l) => l.id === 'mercadoplaya') ?? null
  return local && estadoLocal(local).estado !== 'proximamente'
    ? { interno: true, a: '/mi-prius/pedir/mercadoplaya' }
    : { interno: false, a: FUDO_CARTA }
}
