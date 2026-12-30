import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowUpRight, Clock3, Lock, QrCode, ReceiptText } from 'lucide-react'
import '../styles/mi-prius.css'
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
import { useTituloDocumento } from '../lib/useTituloDocumento'

export const TITULO_MI_PRIUS = 'Mi Prius · Prius Playa Grande'

const TABS = [
  { a: 'hoy', label: 'Hoy' },
  { a: 'unidad', label: 'Mi unidad' },
  { a: 'reservas', label: 'Reservas' },
  { a: 'pedidos', label: 'Pedidos' },
  { a: 'actividades', label: 'Actividades' },
]

const HERO = {
  eyebrow: 'Mi Prius',
  titulo: (
    <>
      Todo lo tuyo,{' '}
      <br />
      <em>en un lugar.</em>
    </>
  ),
  bajada: 'Pedí desde tu carpa, mirá tus reservas y tu unidad, y mostrá tu QR.',
}

// /mi-prius (antes /mi-cuenta), con el diseño de Bolt 1:1: ShellCuenta
// (topbar, hero, footer).
//  - /mi-prius: entrada PÚBLICA, el centro de tarjetas (CentroMiPrius). Es
//    a donde lleva el QR de las carpas (/q → /mi-prius?origen=qr).
//  - /mi-prius/hoy, /unidad, /reservas, /reservas/:codigo, /pedidos,
//    /actividades: lo personal. Sin sesión, candado y "Entrar con Google"
//    que vuelve a la misma pestaña.
//  - /mi-prius/pedir/:local vive afuera (su propio tema, ver App.jsx).
//
// Datos: SOLO mi_cuenta() vía useCuentaCliente (el mismo store del navbar y
// del flujo de reserva), refrescado al entrar. Vínculo pendiente: solo sus
// reservas web y el aviso de recepción; nada del cliente existente.
export default function MiPrius() {
  useTituloDocumento(TITULO_MI_PRIUS)
  const { sesion, cuenta, cargando, refrescar } = useCuentaCliente()
  const userId = sesion?.user?.id ?? null
  const refrescadoRef = useRef(null)
  const hoy = hoyArgentinaISO()
  const { pathname } = useLocation()
  const enEntrada = pathname.replace(/\/+$/, '') === '/mi-prius'
  const tab = TABS.find((t) => pathname.startsWith(`/mi-prius/${t.a}`)) ?? TABS[0]
  // /mi-prius/reservas/<codigo>: el detalle arma su propia grilla.
  const enDetalle = /^\/mi-prius\/reservas\/[^/]+/.test(pathname)

  // Al entrar a la sección (una vez por usuario): la cuenta puede venir
  // cacheada de la landing y estar vieja.
  useEffect(() => {
    if (!userId || refrescadoRef.current === userId) return
    refrescadoRef.current = userId
    refrescar()
  }, [userId, refrescar])

  // La entrada es pública y es el LCP del QR: la foto del hero con prioridad
  // solo acá.
  if (enEntrada) {
    return (
      <ShellCuenta {...HERO} miPrius fotoPrioritaria entrada>
        <Outlet context={{ cuenta, sesion, hoy, cargando, refrescar }} />
      </ShellCuenta>
    )
  }

  const shell = { ...HERO, miPrius: true, fotoPrioritaria: false }
  if (!sesion && cargando) return <ShellCuenta {...shell}><Cargando /></ShellCuenta>
  if (!sesion) {
    return (
      <ShellCuenta {...shell}>
        <NavTabs />
        <Bloqueado titulo={tab.label} />
      </ShellCuenta>
    )
  }
  if (!cuenta) {
    return <ShellCuenta {...shell}>{cargando ? <Cargando /> : <ErrorCuenta onReintentar={refrescar} />}</ShellCuenta>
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
      <ShellCuenta {...shell}>
        <Outlet context={{ cuenta, sesion, hoy }} />
        {pendiente}
      </ShellCuenta>
    )
  }

  return (
    <ShellCuenta {...shell}>
      <div className="account-grid">
        <TarjetaQR cuenta={cuenta} sesion={sesion} hoy={hoy} />
        <div className="dashboard-panel">
          <NavTabs />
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
          <Link to={reserva ? `/mi-prius/reservas/${reserva.codigo}` : '/mi-prius/unidad'} data-tu-estadia>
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

/** Tabs de lo personal, con "Inicio" para volver al centro de tarjetas. */
function NavTabs() {
  return (
    <nav className="tabs" aria-label="Secciones de tu cuenta">
      <NavLink to="/mi-prius" end className={({ isActive }) => (isActive ? 'tab active' : 'tab')} data-tab-inicio>
        Inicio
      </NavLink>
      {TABS.map((t) => (
        <NavLink key={t.a} to={`/mi-prius/${t.a}`} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
          {t.label}
        </NavLink>
      ))}
    </nav>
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

/** Pestaña personal sin sesión: candado y Google, que vuelve a esta misma pestaña. */
function Bloqueado({ titulo }) {
  const [yendo, setYendo] = useState(false)
  async function ingresar() {
    setYendo(true)
    const { ok } = await iniciarSesionGoogle({ volverA: urlDeEstaPagina() })
    if (!ok) setYendo(false)
  }
  return (
    <div className="public-wrap mp-bloqueado">
      <div className="empty-state" data-ingresar-cuenta>
        <div className="empty-icon">
          <Lock size={22} strokeWidth={1.8} />
        </div>
        <h2>{titulo}: entrá con tu cuenta</h2>
        <p>Con tu cuenta de Google ves tus reservas, tu unidad y tu QR.</p>
        <div className="google-slot">
          <BotonGoogle onClick={ingresar} cargando={yendo}>
            Entrar con Google
          </BotonGoogle>
        </div>
        <Link className="mp-link-inicio" to="/mi-prius">
          Volver a Mi Prius
        </Link>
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
