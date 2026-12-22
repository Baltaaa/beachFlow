import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, House, LogOut, Menu, Sparkles, Ticket, UserRound } from 'lucide-react'
import '../../../styles/mi-cuenta.css'
import { useCuentaCliente } from '../useCuentaCliente'
import { iniciarSesionGoogle, urlDeEstaPagina } from '../auth'
import { avatarDe, iniciales, nombreCompleto, nombreCorto } from '../datosCuenta'
import PildoraProximamente from '../../reservas/PildoraProximamente'
import { useReservasOnline } from '../../reservas/useReservasOnline'

// Shell de Mi Prius: réplica 1:1 del diseño de Bolt
// (referencia-bolt/AccountApp.reference.jsx + src/styles/mi-cuenta.css, todo
// bajo .prius-account). Lo usan /mi-prius, /r/:codigo y /reservar.
// Del componente viejo se conserva solo la lógica: useCuentaCliente (sesión,
// mi_cuenta(), cerrarSesion) e iniciarSesionGoogle.

// Anclas reales de la landing (Bolt usaba /#playa y /#opiniones).
// Foto del hero en varios anchos: el celular baja la de 640/960 px en vez de
// la de 1600 px (Lighthouse mobile de /mi-prius).
const HERO_SRC = '/images/prius-home-desktop.webp'
const HERO_SRCSET =
  '/images/prius-home-640.webp 640w, /images/prius-home-960.webp 960w, /images/prius-home-1280.webp 1280w, /images/prius-home-desktop.webp 1600w'
const HERO_SIZES = '100vw'

const NAV = [
  { label: 'Playa & servicios', to: '/#servicios', icon: House },
  { label: 'Salón de eventos', to: '/#eventos', icon: Ticket },
  { label: 'Opiniones', to: '/#testimonios', icon: Sparkles },
]

/**
 * Foto de Google dentro del círculo; si no hay o falla, las iniciales sobre el
 * degradé. `div` como en Bolt (en .guest-row y .popover-user los `span` llevan
 * otro estilo); `span` solo dentro del botón de la pill.
 */
export function AvatarCuenta({ sesion, cuenta, clase = '', enLinea = false }) {
  const src = avatarDe(sesion)
  const [fallo, setFallo] = useState(null)
  const Etiqueta = enLinea ? 'span' : 'div'
  return (
    <Etiqueta className={`avatar ${clase}`.trim()} aria-hidden="true">
      {src && fallo !== src ? (
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFallo(src)} />
      ) : (
        iniciales(cuenta, sesion)
      )}
    </Etiqueta>
  )
}

function TopbarCuenta({ sinReservar = false }) {
  const { sesion, cuenta, cargando, cerrarSesion } = useCuentaCliente()
  const { activo: reservasActivas } = useReservasOnline()
  const navigate = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [perfilAbierto, setPerfilAbierto] = useState(false)
  const [yendo, setYendo] = useState(false)
  const pillRef = useRef(null)
  const popoverRef = useRef(null)

  useEffect(() => {
    if (!perfilAbierto) return
    function afuera(e) {
      if (!pillRef.current?.contains(e.target) && !popoverRef.current?.contains(e.target)) setPerfilAbierto(false)
    }
    function tecla(e) {
      if (e.key === 'Escape') setPerfilAbierto(false)
    }
    document.addEventListener('pointerdown', afuera)
    window.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', afuera)
      window.removeEventListener('keydown', tecla)
    }
  }, [perfilAbierto])

  async function ingresar() {
    setYendo(true)
    const { ok } = await iniciarSesionGoogle({ volverA: urlDeEstaPagina() })
    if (!ok) setYendo(false)
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link className="brand" to="/" aria-label="Prius inicio">
          <img src="/images/prius-logo-white.png" alt="Prius Playa Grande" />
        </Link>
        <nav className="desktop-nav" aria-label="Navegación principal">
          {NAV.map((item) => (
            <Link key={item.label} to={item.to}>
              <item.icon size={14} /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="topbar-actions">
          {/* Lleva a /reservar, como el RESERVÁ de la landing. En /reservar no
              se muestra. */}
          {!sinReservar && (
            <Link className="reserve-button" to="/reservar">
              Reservá
              {reservasActivas === false && <PildoraProximamente />}
            </Link>
          )}
          {sesion ? (
            <button
              ref={pillRef}
              className="profile-pill"
              type="button"
              onClick={() => setPerfilAbierto((v) => !v)}
              aria-expanded={perfilAbierto}
              aria-haspopup="menu"
              aria-label={`Tu cuenta: ${nombreCompleto(cuenta, sesion)}`}
              data-perfil-cuenta
            >
              <AvatarCuenta sesion={sesion} cuenta={cuenta} enLinea />
              <span className="profile-name">{nombreCorto(cuenta, sesion)}</span>
              <ChevronDown size={14} />
            </button>
          ) : (
            !cargando && (
              <button className="profile-pill" type="button" onClick={ingresar} disabled={yendo} data-ingresar-topbar>
                <span className="avatar" aria-hidden="true">
                  <UserRound size={14} />
                </span>
                <span className="profile-name">Ingresar</span>
              </button>
            )
          )}
          <button className="menu-button" type="button" onClick={() => setMenuAbierto((v) => !v)} aria-label="Abrir menú" aria-expanded={menuAbierto}>
            <Menu size={20} />
          </button>
        </div>
      </div>
      {menuAbierto && (
        <div className="mobile-menu">
          {NAV.map(({ label, to }) => (
            <Link to={to} key={label} onClick={() => setMenuAbierto(false)}>
              {label}
            </Link>
          ))}
          {sesion && (
            <>
              <Link to="/mi-prius/reservas" onClick={() => setMenuAbierto(false)}>
                Mis reservas
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuAbierto(false)
                  cerrarSesion()
                }}
              >
                Cerrar sesión
              </button>
            </>
          )}
        </div>
      )}
      {sesion && perfilAbierto && (
        <div ref={popoverRef} className="profile-popover" role="menu" aria-label="Tu cuenta">
          <div className="popover-user">
            <AvatarCuenta sesion={sesion} cuenta={cuenta} />
            <div>
              <strong>{nombreCompleto(cuenta, sesion)}</strong>
              <span>{cuenta?.email || sesion.user?.email || ''}</span>
            </div>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setPerfilAbierto(false)
              navigate('/mi-prius/reservas')
            }}
          >
            <Ticket size={15} /> Mis reservas
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setPerfilAbierto(false)
              cerrarSesion()
            }}
          >
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      )}
    </header>
  )
}

/**
 * Topbar + hero (foto del balneario, capas de sombra y los dos orbes de
 * Bolt) + contenido + footer.
 * `titulo` puede traer <br /> y <em> (la segunda línea en dorado). Sin
 * `titulo` no hay hero (/reservar en Lugar y Confirmar).
 * `heroBajo`: un hero más bajo. `sinReservar`: sin el "Reservá" de la
 * topbar. `pantalla`: /reservar, la página exacta al alto de la pantalla
 * (100dvh, nunca scrollea; sin footer; en mobile y en pantallas bajas, sin
 * topbar). `ancho`: el contenido hasta 1440px (el plano). `fondo`: la foto
 * del hero como fondo de toda la página, debajo de la topbar.
 * `fotoPrioritaria`: la foto del hero con fetchpriority="high" (es el LCP).
 * En Mi Prius solo la entrada la pide; las pestañas la cargan normal.
 */
export default function ShellCuenta({
  eyebrow,
  titulo,
  bajada,
  heroBajo = false,
  sinReservar = false,
  pantalla = false,
  ancho = false,
  fondo = false,
  fotoPrioritaria = true,
  children,
}) {
  const clases = ['prius-account', 'app-shell', pantalla && 'rv-pantalla', ancho && 'rv-ancho'].filter(Boolean).join(' ')
  return (
    <div className={clases}>
      <TopbarCuenta sinReservar={sinReservar} />
      <main id="inicio">
        {fondo && (
          <div className="rv-fondo" aria-hidden="true">
            <img className="hero-photo" src="/images/prius-home-desktop.webp" alt="" decoding="async" fetchPriority="high" />
            <div className="hero-shade" />
          </div>
        )}
        {titulo && (
          <section className={`hero-account${heroBajo ? ' hero-bajo' : ''}`}>
            {/* Foto del hero de la landing (decorativa) + capas de sombra en el
                ink de la landing: lateral para leer el texto, vertical para el
                fade. Orden: foto → capas → orbes → texto. */}
            <img
              className="hero-photo"
              src={HERO_SRC}
              srcSet={HERO_SRCSET}
              sizes={HERO_SIZES}
              alt=""
              aria-hidden="true"
              decoding="async"
              fetchPriority={fotoPrioritaria ? 'high' : 'auto'}
            />
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-inner">
              <div className="eyebrow">
                <span /> {eyebrow}
              </div>
              <h1>{titulo}</h1>
              {bajada && <p>{bajada}</p>}
            </div>
            <div className="hero-orb orb-one" />
            <div className="hero-orb orb-two" />
          </section>
        )}
        <section className="account-content">{children}</section>
      </main>
      <footer className="account-footer">
        <span>PRIUS · PLAYA GRANDE</span>
        <span>Viví el verano a tu manera.</span>
      </footer>
    </div>
  )
}
