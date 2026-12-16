import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowUpRight, Clock3, QrCode, ReceiptText, UserRound } from 'lucide-react'
import { useCuentaCliente } from '../features/cuenta/useCuentaCliente'
import { iniciarSesionGoogle, urlDeEstaPagina } from '../features/cuenta/auth'
import {
  CUENTA_PENDIENTE_NAVBAR,
  TIPO_ALQUILER_LABEL,
  fechaChip,
  reservaParaQR,
  tituloEstadia,
  unidadParaTarjeta,
} from '../features/cuenta/datosCuenta'
import BotonGoogle from '../features/cuenta/BotonGoogle'
import ShellCuenta from '../features/cuenta/pagina/ShellCuenta'
import TarjetaQR, { ID_PASE } from '../features/cuenta/pagina/TarjetaQR'
import { hoyArgentinaISO } from '../features/reservas/fechas'
import { unidadConEmoji } from '../lib/unidadIcono'

const TABS = [
  { a: 'hoy', label: 'Hoy' },
  { a: 'unidad', label: 'Mi unidad' },
  { a: 'reservas', label: 'Reservas' },
  { a: 'pedidos', label: 'Pedidos' },
  { a: 'actividades', label: 'Actividades' },
]

// /mi-cuenta (Fase 6B, Tarea 5) con el diseño de Bolt 1:1 (rebranding 12/2026):
// ShellCuenta (topbar, hero, footer) + .account-grid con "Tu pase Prius" y el
// panel de tabs. Tabs en la URL (/mi-cuenta/hoy, /unidad, /reservas, /pedidos,
// /actividades) y el detalle de cada reserva en /mi-cuenta/reservas/<codigo>.
//
// Datos: SOLO mi_cuenta() vía useCuentaCliente (el mismo store del navbar y
// del flujo de reserva), refrescado al entrar y al confirmar una reserva.
// Vínculo pendiente: solo sus reservas web y el aviso de recepción (en el
// .info-strip); nada del cliente existente.
// Ocultos hasta que existan: el info-strip de consumos y la card "Recomendado
// para vos". "Tu estadía" solo con un dato real.
export default function MiCuenta() {
  const { sesion, cuenta, cargando, refrescar } = useCuentaCliente()
  const userId = sesion?.user?.id ?? null
  const refrescadoRef = useRef(null)
  const hoy = hoyArgentinaISO()
  const { pathname } = useLocation()
  const tab = TABS.find((t) => pathname.startsWith(`/mi-cuenta/${t.a}`)) ?? TABS[0]
  // /mi-cuenta/reservas/<codigo>: el detalle arma su propia grilla (B.6).
  const enDetalle = /^\/mi-cuenta\/reservas\/[^/]+/.test(pathname)

  // Al entrar a la sección (una vez por usuario): la cuenta puede venir
  // cacheada de la landing y estar vieja.
  useEffect(() => {
    if (!userId || refrescadoRef.current === userId) return
    refrescadoRef.current = userId
    refrescar()
  }, [userId, refrescar])

  const hero = {
    eyebrow: 'Mi cuenta Prius',
    titulo: (
      <>
        Todo lo tuyo,
        <br />
        <em>en un lugar.</em>
      </>
    ),
    bajada: 'Tus reservas, tu unidad y tus pedidos. Mostrá tu QR y listo.',
  }

  if (!sesion && cargando) return <ShellCuenta {...hero}><Cargando /></ShellCuenta>
  if (!sesion) return <ShellCuenta {...hero}><Ingresar /></ShellCuenta>
  if (!cuenta) {
    return <ShellCuenta {...hero}>{cargando ? <Cargando /> : <ErrorCuenta onReintentar={refrescar} />}</ShellCuenta>
  }

  const reserva = reservaParaQR(cuenta.reservas_web, hoy)
  const unidad = reserva ? null : unidadParaTarjeta(cuenta, hoy)
  const pendiente = cuenta.vinculo === 'pendiente' && (
    <div className="info-strip" data-aviso-pendiente>
      <div className="info-icon">
        <Clock3 size={19} />
      </div>
      <div>
        <strong>{CUENTA_PENDIENTE_NAVBAR}</strong>
        <span>Mientras tanto, acá ves las reservas que hiciste con esta cuenta.</span>
      </div>
    </div>
  )

  if (enDetalle) {
    return (
      <ShellCuenta {...hero}>
        <Outlet context={{ cuenta, sesion, hoy }} />
        {pendiente}
      </ShellCuenta>
    )
  }

  return (
    <ShellCuenta {...hero}>
      <div className="account-grid">
        <TarjetaQR cuenta={cuenta} sesion={sesion} hoy={hoy} />
        <div className="dashboard-panel">
          <nav className="tabs" aria-label="Secciones de tu cuenta">
            {TABS.map((t) => (
              <NavLink key={t.a} to={`/mi-cuenta/${t.a}`} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
                {t.label}
              </NavLink>
            ))}
          </nav>
          <div className="dashboard-heading">
            <div>
              <span className="section-kicker">Tu experiencia Prius</span>
              <h2>{tab.label}</h2>
            </div>
            <div className="date-chip">
              <Clock3 size={14} /> {fechaChip(hoy)}
            </div>
          </div>
          <Outlet context={{ cuenta, sesion, hoy }} />
          {reserva && (
            <div className="quick-actions">
              <div className="quick-copy">
                <div className="quick-icon">
                  <QrCode size={20} />
                </div>
                <div>
                  <strong>Tu Prius en el bolsillo</strong>
                  <p>Accedé rápido a tu QR y disfrutá sin vueltas.</p>
                </div>
              </div>
              <button
                className="outline-button"
                type="button"
                onClick={() => document.getElementById(ID_PASE)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              >
                Ver mi QR <ArrowUpRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>

      {pendiente}

      {(reserva || unidad) && (
        <div className="lower-cards">
          <Link to={reserva ? `/mi-cuenta/reservas/${reserva.codigo}` : '/mi-cuenta/unidad'} data-tu-estadia>
            <article>
              <div className="card-icon blue">
                <ReceiptText size={19} />
              </div>
              <div>
                <span>Tu estadía</span>
                <h3>
                  {reserva
                    ? tituloEstadia(reserva)
                    : `${unidadConEmoji(unidad.tipo, unidad.numero)} · ${TIPO_ALQUILER_LABEL[unidad.tipo_alquiler] ?? unidad.tipo_alquiler}`}
                </h3>
                <p>{reserva ? 'Ver detalles de tu reserva.' : 'Ver los detalles de tu unidad.'}</p>
              </div>
              <ArrowUpRight size={18} />
            </article>
          </Link>
        </div>
      )}
    </ShellCuenta>
  )
}

/** Cargando: la misma grilla (252px + panel) con skeletons, sin spinner. */
function Cargando() {
  return (
    <div className="account-grid" data-cargando-cuenta aria-busy="true" aria-label="Cargando tu cuenta">
      <div className="skeleton sk-qr" />
      <div className="dashboard-panel">
        <div className="skeleton sk-tabs" />
        <div className="skeleton sk-heading" />
        <div className="skeleton sk-empty" />
      </div>
    </div>
  )
}

function Ingresar() {
  const [yendo, setYendo] = useState(false)
  async function ingresar() {
    setYendo(true)
    const { ok } = await iniciarSesionGoogle({ volverA: urlDeEstaPagina() })
    if (!ok) setYendo(false)
  }
  return (
    <div className="public-wrap">
      <div className="empty-state" data-ingresar-cuenta>
        <div className="empty-icon">
          <UserRound size={22} strokeWidth={1.8} />
        </div>
        <h2>Ingresá a tu cuenta</h2>
        <p>Con tu cuenta de Google ves tus reservas y tu QR.</p>
        <div className="google-slot">
          <BotonGoogle onClick={ingresar} cargando={yendo}>
            Continuar con Google
          </BotonGoogle>
        </div>
      </div>
    </div>
  )
}

function ErrorCuenta({ onReintentar }) {
  return (
    <div className="public-wrap">
      <div className="empty-state" data-error-cuenta>
        <div className="empty-icon">
          <AlertCircle size={22} strokeWidth={1.8} />
        </div>
        <h2>No pudimos cargar tu cuenta</h2>
        <p>Probá de nuevo en un momento.</p>
        <button className="yellow-button" type="button" onClick={onReintentar}>
          Reintentar
        </button>
      </div>
    </div>
  )
}
