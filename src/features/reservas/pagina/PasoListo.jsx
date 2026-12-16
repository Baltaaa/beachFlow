import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, House } from 'lucide-react'
import TarjetaQR from '../../cuenta/pagina/TarjetaQR'
import { BadgeReserva } from '../../cuenta/pagina/estadoReserva'
import { formatoPesos, resumenFechas, hoyArgentinaISO } from '../fechas'
import {
  EMAIL_RESERVA_ACTIVO,
  LISTO_A_ABONAR,
  LISTO_EMAIL,
  LISTO_EYEBROW,
  LISTO_VER_EN_CUENTA,
  LISTO_VOLVER,
  MENSAJE_PRECONFIRMADA_PASO6,
} from '../mensajes'
import { useReservar } from './useFlowReservar'

/**
 * Listo: la reserva ya existe. La tarjeta "Tu pase Prius" de Mi cuenta con el
 * QR y el código reales, el badge (una reserva web sin pago nace
 * preconfirmada; cuando mi_cuenta() la trae, se usa la suya) y "Mostrá este QR
 * en recepción". Refresca la cuenta como el Paso 6 anterior.
 */
export default function PasoListo() {
  const { config, state, cuentaCliente } = useReservar()
  const { resultado } = state
  const codigo = resultado?.codigo
  const { sesion, cuenta, refrescar } = cuentaCliente
  const hoy = hoyArgentinaISO()

  useEffect(() => {
    if (codigo) refrescar()
  }, [codigo, refrescar])

  if (!codigo) return null

  const reserva = cuenta?.reservas_web?.find((r) => r.codigo === codigo) ?? { codigo, estado: 'preconfirmada' }
  const hora = config?.hora_corte_noshow?.slice(0, 5) ?? '12:00'
  const primerDia = resumenFechas(state.fechas.desde, state.fechas.desde).split(' · ')[0]

  // El pase y los datos pueden scrollear por dentro en un celular chico; los
  // botones quedan siempre a la vista, debajo.
  return (
    <div className="rv-listo-pantalla">
      <div className="account-grid rv-listo" data-paso-listo>
        <TarjetaQR cuenta={cuenta} sesion={sesion} hoy={hoy} reserva={reserva} />
        <div className="dashboard-panel">
          <div className="detail-panel rv-listo-panel">
            <span className="section-kicker">{LISTO_EYEBROW}</span>
            <h2 data-codigo-creado>{codigo}</h2>
            <BadgeReserva estado={reserva.estado} />
            <p className="rv-listo-texto">{MENSAJE_PRECONFIRMADA_PASO6(hora, primerDia)}</p>
            {resultado.total != null && (
              <dl className="detail-data">
                <div>
                  <dt>{LISTO_A_ABONAR}</dt>
                  <dd>{formatoPesos(resultado.total)}</dd>
                </div>
              </dl>
            )}
            {EMAIL_RESERVA_ACTIVO && state.datos.email && <p className="rv-ayuda">{LISTO_EMAIL(state.datos.email)}</p>}
          </div>
        </div>
      </div>
      <div className="rv-listo-acciones">
        <Link className="yellow-button" to={`/mi-cuenta/reservas/${codigo}`} data-ver-en-cuenta>
          {LISTO_VER_EN_CUENTA} <ArrowUpRight size={15} />
        </Link>
        <Link className="outline-button on-light" to="/">
          <House size={14} /> {LISTO_VOLVER}
        </Link>
      </div>
    </div>
  )
}
