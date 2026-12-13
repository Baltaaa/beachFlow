import { Check, Clock3 } from 'lucide-react'
import { BADGE_CONFIRMADA, BADGE_PRECONFIRMADA } from '../../reservas/mensajes'

// Estado de una reserva web con los mismos textos en /r/:codigo y en
// /mi-cuenta (la explicación, en datosCuenta.textoEstadoReserva). Nunca "confirmada" para una reserva sin
// pagar: eso es "Preconfirmada — pagás al llegar".
// Dibujo: .qr-badge de Bolt (mi-cuenta.css). Confirmada en gold-soft, como el
// "Pase digital activo" de la referencia; el resto en chip neutro.
const BADGE = {
  confirmada: { texto: BADGE_CONFIRMADA, clase: '', Icono: Check },
  vencida: { texto: 'Vencida', clase: 'neutral', Icono: null },
  cancelada: { texto: 'Cancelada', clase: 'neutral', Icono: null },
  preconfirmada: { texto: BADGE_PRECONFIRMADA, clase: 'neutral', Icono: Clock3 },
}

export function BadgeReserva({ estado }) {
  const { texto, clase, Icono } = BADGE[estado] ?? BADGE.preconfirmada
  return (
    <span data-badge-reserva={estado} className={`qr-badge ${clase}`.trim()}>
      {Icono && <Icono size={12} />} {texto}
    </span>
  )
}
