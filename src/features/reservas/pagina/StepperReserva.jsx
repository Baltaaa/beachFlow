import { Link } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { PASOS_RESERVAR, STEPPER_VOLVER_INICIO } from '../mensajes'

// "1 Fechas · 2 Lugar · 3 Confirmar" con el dibujo de los tabs de Mi cuenta
// (.tabs / .tab.active). Los pasos ya hechos son links para volver; los
// siguientes no se pueden tocar. En Listo ('listo') los tres están hechos y
// ninguno es link (la reserva ya está creada).
export default function StepperReserva({ paso }) {
  const listo = paso === 'listo'
  const actual = listo ? PASOS_RESERVAR.length : PASOS_RESERVAR.findIndex((p) => p.id === paso)
  return (
    <nav className="tabs rv-stepper" aria-label="Pasos de la reserva" data-stepper-reserva>
      {PASOS_RESERVAR.map((p, i) => {
        const contenido = (
          <>
            <span className="rv-paso-numero" aria-hidden="true">
              {i < actual ? <Check size={11} strokeWidth={3} /> : i + 1}
            </span>
            {p.label}
          </>
        )
        if (i === actual) {
          return (
            <span key={p.id} className="tab active" aria-current="step">
              {contenido}
            </span>
          )
        }
        if (i < actual && listo) {
          return (
            <span key={p.id} className="tab rv-paso-hecho">
              {contenido}
            </span>
          )
        }
        if (i < actual) {
          return (
            <Link key={p.id} to={p.ruta} className="tab rv-paso-hecho">
              {contenido}
            </Link>
          )
        }
        return (
          <span key={p.id} className="tab rv-paso-siguiente" aria-disabled="true">
            {contenido}
          </span>
        )
      })}
    </nav>
  )
}

/**
 * Mobile y pantallas bajas (sin topbar): "← · 2 de 3 · Elegí tu lugar". En
 * Fechas la flecha vuelve al inicio.
 */
export function StepperCompacto({ paso }) {
  const actual = PASOS_RESERVAR.findIndex((p) => p.id === paso)
  const anterior = PASOS_RESERVAR[actual - 1]
  return (
    <div className="rv-stepper-compacto" data-stepper-compacto>
      <Link
        to={anterior ? anterior.ruta : '/'}
        className="rv-volver"
        aria-label={anterior ? `Volver a ${anterior.label}` : STEPPER_VOLVER_INICIO}
      >
        <ArrowLeft size={18} />
      </Link>
      <span className="rv-de">
        {actual + 1} de {PASOS_RESERVAR.length}
      </span>
      <span aria-hidden="true">·</span>
      <strong>{PASOS_RESERVAR[actual].titulo}</strong>
    </div>
  )
}
