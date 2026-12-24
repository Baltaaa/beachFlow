import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, Copy, Download, QrCode, Sparkles } from 'lucide-react'
import { TIPO_ALQUILER_LABEL, nombreCompleto, reservaParaQR, unidadParaTarjeta } from '../datosCuenta'
import { unidadConEmoji } from '../../../lib/unidadIcono'
import { BadgeReserva } from './estadoReserva'
import { AvatarCuenta } from './ShellCuenta'
import { useQrReserva } from './useQrReserva'
import PildoraProximamente from '../../reservas/PildoraProximamente'
import { useReservasOnline } from '../../reservas/useReservasOnline'
import { RESERVAS_ONLINE, RUTA_RESERVAR } from '../../../lib/flags'

export const TEXTO_QR_RECEPCION = 'Mostrá este QR en recepción.'
export const TEXTO_QR_PERSONAL_PRONTO = 'Tu QR personal para pedidos y actividades llega pronto'
export const ID_PASE = 'pase-prius'

// "Tu pase Prius" (aside.qr-card de Bolt), a la izquierda; arriba en mobile.
// 1. Con una reserva web activa (en curso o la próxima): su QR real, el mismo
//    de /r/<codigo>, dentro de .qr-frame; el código en .qr-code, el estado en
//    .qr-badge y "Copiar código".
// 2. Sin reserva web pero con una unidad vigente (vínculo confirmado): el
//    marco con el placeholder y la unidad. El QR personal para pedidos y
//    actividades es de la fase de recreación (necesita firma del servidor):
//    acá no se inventa ninguno.
// 3. Sin nada: el marco con el placeholder y "Reservar".
// Debajo, siempre el avatar, el nombre y el email de la cuenta.
// `reserva`: en el detalle (/mi-prius/reservas/:codigo) la tarjeta muestra
// ESA reserva y suma "Descargar QR".
// `simulacion` ({ placeholder, badge }): el Listo del pago simulado. Sin QR ni
// código (no existe ninguna reserva): el marco con el placeholder y el badge.
export default function TarjetaQR({ cuenta, sesion, hoy, reserva: reservaFija = null, simulacion = null }) {
  const { activo: reservasActivas } = useReservasOnline()
  const reserva = simulacion ? null : (reservaFija ?? reservaParaQR(cuenta?.reservas_web, hoy))
  const unidad = reserva || simulacion ? null : unidadParaTarjeta(cuenta, hoy)
  const qr = useQrReserva(reserva?.codigo)
  const email = cuenta?.email || sesion?.user?.email || ''
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!copiado) return
    const t = setTimeout(() => setCopiado(false), 2000)
    return () => clearTimeout(t)
  }, [copiado])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(reserva.codigo)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <aside id={ID_PASE} className="qr-card" data-tarjeta-qr={simulacion ? 'simulacion' : reserva ? 'reserva' : unidad ? 'unidad' : 'vacia'}>
      <div className="qr-heading">
        <div className="mini-mark">
          <Sparkles size={14} strokeWidth={2.5} />
        </div>
        <span>Tu pase Prius</span>
      </div>

      {simulacion ? (
        <>
          <div className="qr-frame">
            <div className="qr-placeholder">
              <QrCode size={38} strokeWidth={1.25} />
              <span>{simulacion.placeholder}</span>
            </div>
          </div>
          <span className="qr-badge" data-badge-simulacion>
            <Check size={12} /> {simulacion.badge}
          </span>
        </>
      ) : reserva ? (
        <>
          <div className="qr-frame">
            {reservaFija ? (
              qr ? <img src={qr} alt={`QR de la reserva ${reserva.codigo}`} /> : <div className="qr-loading" />
            ) : (
              <Link to={`/mi-prius/reservas/${reserva.codigo}`} aria-label={`Ver la reserva ${reserva.codigo}`}>
                {qr ? <img src={qr} alt={`QR de la reserva ${reserva.codigo}`} /> : <div className="qr-loading" />}
              </Link>
            )}
          </div>
          <div className="qr-code">{reserva.codigo}</div>
          <BadgeReserva estado={reserva.estado} />
          <p className="qr-note">{TEXTO_QR_RECEPCION}</p>
          {reservaFija && qr && (
            <a className="yellow-button" href={qr} download={`prius-${reserva.codigo}.png`}>
              <Download size={16} /> Descargar QR
            </a>
          )}
        </>
      ) : (
        <>
          <div className="qr-frame">
            <div className="qr-placeholder">
              <QrCode size={38} strokeWidth={1.25} />
              <span>{unidad ? TEXTO_QR_PERSONAL_PRONTO : 'Acá aparece el QR de tu próxima reserva'}</span>
            </div>
          </div>
          {unidad ? (
            <div className="qr-code">
              {unidadConEmoji(unidad.tipo, unidad.numero)} · {TIPO_ALQUILER_LABEL[unidad.tipo_alquiler] ?? unidad.tipo_alquiler}
            </div>
          ) : (
            <Link className="yellow-button" to={RUTA_RESERVAR}>
              <CalendarDays size={16} /> Reservar
              {RESERVAS_ONLINE && reservasActivas === false && <PildoraProximamente />}
            </Link>
          )}
        </>
      )}

      <div className="qr-divider" />
      <div className="guest-row">
        <AvatarCuenta sesion={sesion} cuenta={cuenta} clase="avatar-small" />
        <div>
          <strong data-nombre-cuenta>{nombreCompleto(cuenta, sesion)}</strong>
          <span>{email}</span>
        </div>
      </div>
      {reserva && (
        <button className="copy-button" type="button" onClick={copiar}>
          {copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? '¡Copiado!' : 'Copiar código'}
        </button>
      )}
    </aside>
  )
}
