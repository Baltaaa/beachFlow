import { BadgeReserva } from './estadoReserva'

/**
 * Detalle con el QR (también lo usa la página pública /r/:codigo). `datos` son
 * las filas [label, valor] y `acciones` los botones de abajo.
 */
export function TarjetaDetalle({ codigo, estado, qr, explicacion, titular, datos, acciones, ...resto }) {
  return (
    <div className="detail-card" {...resto}>
      <div className="detail-main">
        <div className="qr-frame">{qr ? <img src={qr} alt={`QR de la reserva ${codigo}`} /> : <div className="qr-loading" />}</div>
        <div className="detail-info">
          <BadgeReserva estado={estado} />
          <div className="detail-code">{codigo}</div>
          {titular && <p className="detail-titular">{titular}</p>}
          {explicacion && <p className="detail-note">{explicacion}</p>}
          <dl className="detail-data">
            {datos.map(([label, valor]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="detail-actions">{acciones}</div>
    </div>
  )
}
