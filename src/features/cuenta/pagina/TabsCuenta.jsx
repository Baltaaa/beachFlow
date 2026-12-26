import { Link, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CalendarDays, Coffee, House, ReceiptText, SearchX, ShoppingBasket, Sparkles, Ticket, Utensils } from 'lucide-react'
import { URL_RESERVA } from '../../../lib/reservas-contrato'
import { useConfigReservas } from '../../reservas/useConfigReservas'
import { formatoPesos, resumenFechas } from '../../reservas/fechas'
import {
  TIPO_ALQUILER_LABEL,
  unidadesConEmoji,
  reservasDeHoy,
  textoEstadoReserva,
  unidadesDeHoy,
} from '../datosCuenta'
import { BadgeReserva } from './estadoReserva'
import TarjetaQR from './TarjetaQR'
import { unidadConEmoji } from '../../../lib/unidadIcono'
import { useLocales, useMisPedidos } from '../../pedidos/hooks'
import { estadoLocal, textoEstadoLocal } from '../../pedidos/horario'
import { nombreCortoLocal } from '../../pedidos/mensaje'
import { precio } from '../../pedidos/formato'
import PildoraProximamente from '../../reservas/PildoraProximamente'
import { useReservasOnline } from '../../reservas/useReservasOnline'
import { RESERVAS_ONLINE, RUTA_RESERVAR } from '../../../lib/flags'

export const VACIO_HOY = 'Todavía no tenés actividades programadas para hoy.'
export const VACIO_PEDIDOS = 'Cuando pidas al café o al mercado desde tu carpa, tus pedidos van a aparecer acá.'
export const VACIO_ACTIVIDADES = 'Próximamente: actividades recreativas del balneario'
export const VACIO_UNIDAD = 'Todavía no tenés una unidad asignada'

const MAPS_URL = 'https://www.google.com/maps/place/?q=place_id:ChIJQaFra8rdhJURflMJm96GTPQ'

/** Ícono de WhatsApp (lucide no lo trae), del mismo trazo que el resto. */
function IconoWhatsapp() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.758.459 3.474 1.33 4.982L2 22l5.176-1.332c1.458.796 3.097 1.215 4.832 1.216h.004c5.507 0 9.99-4.479 9.99-9.985 0-2.667-1.039-5.176-2.927-7.062A9.927 9.927 0 0 0 12.012 2zm0 18.334h-.003c-1.488 0-2.947-.4-4.218-1.155l-.302-.18-3.132.806.835-3.042-.198-.312a8.318 8.318 0 0 1-1.272-4.464c0-4.587 3.733-8.318 8.322-8.318 2.222 0 4.312.866 5.882 2.436a8.27 8.27 0 0 1 2.433 5.883c0 4.588-3.733 8.318-8.322 8.318zm4.562-6.229c-.25-.125-1.48-.73-1.71-.813-.23-.083-.397-.125-.563.125-.166.25-.646.813-.791.979-.145.166-.291.187-.541.062-.25-.125-1.056-.39-2.012-1.242-.744-.663-1.247-1.482-1.393-1.732-.146-.25-.015-.385.11-.51.112-.112.25-.291.375-.437.125-.146.166-.25.25-.417.083-.166.042-.312-.021-.437-.062-.125-.563-1.354-.771-1.854-.203-.488-.41-.422-.563-.43-.145-.007-.312-.01-.479-.01-.167 0-.437.062-.666.312-.229.25-.875.854-.875 2.083 0 1.229.896 2.417 1.021 2.583.125.167 1.763 2.693 4.272 3.776.597.258 1.063.412 1.426.528.599.19 1.144.163 1.575.099.481-.072 1.48-.604 1.688-1.188.208-.583.208-1.083.146-1.188-.063-.104-.229-.166-.479-.291z" />
    </svg>
  )
}

// Contenido de cada tab de /mi-prius dentro del .dashboard-panel de Bolt.
// El título de la tab (.dashboard-heading) lo pone MiCuenta. Los datos son
// todos los de mi_cuenta(); el .empty-state solo aparece cuando no hay datos.

/** .empty-state de Bolt. Sin `conReservar`, sin botón (Pedidos, Actividades). */
function Vacio({ icono, titulo, texto, conReservar = false }) {
  const Icono = icono
  const { activo } = useReservasOnline()
  return (
    <div className="empty-state" data-vacio>
      <div className="empty-icon">
        <Icono size={22} strokeWidth={1.8} />
      </div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
      {conReservar && (
        <Link className="yellow-button" to={RUTA_RESERVAR}>
          <CalendarDays size={16} /> Reservar ahora {RESERVAS_ONLINE && activo === false ? <PildoraProximamente /> : <ArrowUpRight size={15} />}
        </Link>
      )}
    </div>
  )
}

/** Fila de una reserva web (lenguaje de .lower-cards article): abre su detalle con el QR. */
function FilaReserva({ reserva }) {
  return (
    <Link to={`/mi-prius/reservas/${reserva.codigo}`} data-reserva={reserva.codigo} className="account-row">
      <div className="card-icon yellow">
        <Ticket size={19} />
      </div>
      <div className="row-body">
        <span className="row-label">Reserva</span>
        <h3>
          {reserva.codigo} · {unidadesConEmoji(reserva.unidades)}
        </h3>
        <p>
          {resumenFechas(reserva.desde, reserva.hasta)} · Total {formatoPesos(reserva.total) ?? '—'}
          {reserva.saldo > 0 && (
            <>
              {' · '}
              <span className="row-saldo">Saldo {formatoPesos(reserva.saldo)}</span>
            </>
          )}
        </p>
      </div>
      <div className="row-end">
        <BadgeReserva estado={reserva.estado} />
        <ArrowUpRight size={18} />
      </div>
    </Link>
  )
}

function FilaUnidad({ unidad, hoy }) {
  const esHoy = !!hoy && unidad.desde <= hoy && hoy <= unidad.hasta
  return (
    <div data-unidad={`${unidad.tipo}-${unidad.numero}`} className={`account-row${esHoy ? ' mp-hoy' : ''}`} data-unidad-hoy={esHoy || undefined}>
      <div className="card-icon blue">
        <House size={19} />
      </div>
      <div className="row-body">
        <span className="row-label">Unidad</span>
        <h3>{unidadConEmoji(unidad.tipo, unidad.numero)}</h3>
        <p>
          {TIPO_ALQUILER_LABEL[unidad.tipo_alquiler] ?? unidad.tipo_alquiler} · {resumenFechas(unidad.desde, unidad.hasta)}
        </p>
      </div>
      {esHoy && (
        <div className="row-end">
          <span className="qr-badge mp-badge-hoy">Hoy</span>
        </div>
      )}
    </div>
  )
}

/** "¿Antojo?" en Hoy: solo si La Boyita está tomando pedidos (crema y verde). */
function TarjetaAntojo() {
  const { locales } = useLocales()
  const boyita = locales?.find((l) => l.id === 'laboyita')
  if (!boyita || estadoLocal(boyita).estado === 'proximamente') return null
  return (
    <Link className="mp-antojo" to="/mi-prius/pedir/laboyita" data-tarjeta-antojo>
      <Coffee size={20} aria-hidden="true" />
      <span>
        <strong>¿Antojo?</strong> Pedí a La Boyita sin moverte de la carpa
      </span>
      <ArrowUpRight size={18} aria-hidden="true" />
    </Link>
  )
}

/** Hoy: reservas web de hoy y la unidad vigente hoy (temporada primero). */
export function TabHoy() {
  const { cuenta, hoy } = useOutletContext()
  const reservas = reservasDeHoy(cuenta?.reservas_web, hoy)
  const unidades = cuenta?.vinculo === 'confirmado' ? unidadesDeHoy(cuenta.unidades_vigentes, hoy, reservas) : []
  if (reservas.length === 0 && unidades.length === 0) {
    return (
      <>
        <TarjetaAntojo />
        <Vacio icono={CalendarDays} titulo="Tu día empieza acá" texto={VACIO_HOY} conReservar />
      </>
    )
  }
  return (
    <>
      <TarjetaAntojo />
      <div className="account-list">
        {unidades.map((u) => (
          <FilaUnidad key={`${u.tipo}-${u.numero}-${u.desde}`} unidad={u} hoy={hoy} />
        ))}
        {reservas.map((r) => (
          <FilaReserva key={r.codigo} reserva={r} />
        ))}
      </div>
    </>
  )
}

/** Mi unidad: unidades_vigentes (solo con vínculo confirmado). */
export function TabUnidad() {
  const { cuenta, hoy } = useOutletContext()
  const unidades = cuenta?.vinculo === 'confirmado' ? cuenta.unidades_vigentes ?? [] : []
  if (unidades.length === 0) {
    const texto =
      cuenta?.vinculo === 'pendiente'
        ? 'Cuando confirmemos tu cuenta en recepción, acá vas a ver tu unidad.'
        : 'Cuando tengas una unidad asignada, la vas a ver acá.'
    return <Vacio icono={House} titulo={VACIO_UNIDAD} texto={texto} conReservar />
  }
  return (
    <div className="account-list">
      {unidades.map((u) => (
        <FilaUnidad key={`${u.tipo}-${u.numero}-${u.desde}`} unidad={u} hoy={hoy} />
      ))}
    </div>
  )
}

/** Reservas: las reservas web de ESTA cuenta (mi_cuenta().reservas_web). */
export function TabReservas() {
  const { cuenta } = useOutletContext()
  const reservas = cuenta?.reservas_web ?? []
  if (reservas.length === 0) {
    return <Vacio icono={Ticket} titulo="Sin reservas próximas" texto="Cuando reserves un espacio, lo vas a ver acá." conReservar />
  }
  return (
    <div className="account-list">
      {reservas.map((r) => (
        <FilaReserva key={r.codigo} reserva={r} />
      ))}
    </div>
  )
}

export { TarjetaDetalle } from './TarjetaDetalle'

/**
 * /mi-prius/reservas/:codigo — detalle con la misma grilla de 252px + panel:
 * a la izquierda "Tu pase Prius" con el QR de ESTA reserva y "Descargar QR";
 * a la derecha los datos, "Compartir por WhatsApp" y "Cómo llegar".
 */
export function DetalleReserva() {
  const { codigo } = useParams()
  const { cuenta, sesion, hoy } = useOutletContext()
  const { config } = useConfigReservas()
  const reserva = cuenta?.reservas_web?.find((r) => r.codigo === codigo) ?? null

  const volver = (
    <Link className="copy-button back-link" to="/mi-prius/reservas">
      <ArrowLeft size={14} /> Volver a mis reservas
    </Link>
  )

  if (!reserva) {
    return (
      <div>
        {volver}
        <div className="empty-state" data-vacio>
          <div className="empty-icon">
            <SearchX size={22} strokeWidth={1.8} />
          </div>
          <h2>No encontramos esa reserva en tu cuenta.</h2>
          <p>Si tenés el código, la podés buscar igual.</p>
          <Link className="outline-button on-light" to={`/r/${codigo}`}>
            Buscarla por su código <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    )
  }

  const explicacion = textoEstadoReserva(reserva, config)
  const linkWhatsapp = `https://wa.me/?text=${encodeURIComponent(`Mi reserva en Prius Playa Grande: ${URL_RESERVA(reserva.codigo)}`)}`
  const datos = [
    ['Unidades', unidadesConEmoji(reserva.unidades)],
    ['Fechas', resumenFechas(reserva.desde, reserva.hasta)],
    ...(reserva.total != null ? [['Total', formatoPesos(reserva.total)]] : []),
    ...(reserva.saldo != null ? [['Saldo', formatoPesos(reserva.saldo)]] : []),
  ]

  return (
    <div data-detalle-reserva={reserva.codigo}>
      {volver}
      <div className="account-grid">
        <TarjetaQR cuenta={cuenta} sesion={sesion} hoy={hoy} reserva={reserva} />
        <div className="dashboard-panel">
          <div className="detail-panel">
            <span className="section-kicker">Tu reserva</span>
            <h2>{reserva.codigo}</h2>
            <BadgeReserva estado={reserva.estado} />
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
          <div className="detail-links">
            <a className="share-button" href={linkWhatsapp} target="_blank" rel="noopener noreferrer">
              <IconoWhatsapp /> Compartir por WhatsApp
            </a>
            <a className="map-link" href={MAPS_URL} target="_blank" rel="noopener noreferrer">
              Cómo llegar <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

const ESTADO_PEDIDO = { generado: 'Generado', confirmado: 'Confirmado', entregado: 'Entregado', cancelado: 'Cancelado' }
const FECHA_PEDIDO = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Pedidos: los locales (para pedir) y "Mis pedidos" (pedidos_locales de esta cuenta). */
export function TabPedidos() {
  const { sesion } = useOutletContext()
  const { locales } = useLocales()
  const { pedidos, error } = useMisPedidos(sesion?.user?.id ?? null)
  const nombres = Object.fromEntries((locales ?? []).map((l) => [l.id, nombreCortoLocal(l)]))
  return (
    <div className="account-list" data-tab-pedidos>
      {(locales ?? []).map((l) => {
        const estado = estadoLocal(l)
        const activo = estado.estado !== 'proximamente'
        const Icono = l.id === 'laboyita' ? Coffee : ShoppingBasket
        const contenido = (
          <>
            <div className={`card-icon ${l.id === 'laboyita' ? 'cafe' : 'yellow'}`}>
              <Icono size={19} />
            </div>
            <div className="row-body">
              <span className="row-label">Pedí a</span>
              <h3>{nombreCortoLocal(l)}</h3>
              <p>{textoEstadoLocal(estado)}</p>
            </div>
            {activo && (
              <div className="row-end">
                <ArrowUpRight size={18} />
              </div>
            )}
          </>
        )
        return activo ? (
          <Link key={l.id} to={`/mi-prius/pedir/${l.id}`} className="account-row" data-local={l.id}>
            {contenido}
          </Link>
        ) : (
          <div key={l.id} className="account-row mp-inactiva" data-local={l.id}>
            {contenido}
          </div>
        )
      })}

      <h3 className="mp-subtitulo">Mis pedidos</h3>
      {error ? (
        <p className="mp-nota">No pudimos cargar tus pedidos. Probá de nuevo en un momento.</p>
      ) : pedidos === null ? (
        <div className="skeleton sk-empty" aria-busy="true" aria-label="Cargando tus pedidos" />
      ) : pedidos.length === 0 ? (
        <Vacio icono={Utensils} titulo="Todavía no hiciste pedidos" texto={VACIO_PEDIDOS} />
      ) : (
        pedidos.map((p) => (
          <div key={p.id} className="account-row" data-pedido={p.codigo}>
            <div className="card-icon blue">
              <ReceiptText size={19} />
            </div>
            <div className="row-body">
              <span className="row-label">{nombres[p.local_id] ?? p.local_id}</span>
              <h3>
                #{p.codigo} · {p.unidad_label}
              </h3>
              <p>
                {FECHA_PEDIDO.format(new Date(p.created_at))} · {precio(p.total)}
              </p>
            </div>
            <div className="row-end">
              <span className={`qr-badge${p.estado === 'cancelado' ? ' neutral' : ''}`}>{ESTADO_PEDIDO[p.estado] ?? p.estado}</span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export function TabActividades() {
  return <Vacio icono={Sparkles} titulo="Descubrí Prius" texto={VACIO_ACTIVIDADES} />
}
