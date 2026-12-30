import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Menu,
  X,
  LayoutGrid,
  UtensilsCrossed,
  MessageSquare,
} from 'lucide-react'
import ChipCuenta, { PuntoAviso } from '../../features/cuenta/ChipCuenta'
import PildoraProximamente from '../../features/reservas/PildoraProximamente'
import { useReservasOnline } from '../../features/reservas/useReservasOnline'
import { RESERVAS_ONLINE } from '../../lib/flags'
import { useCuentaCliente } from '../../features/cuenta/useCuentaCliente'
import { hayQueContinuar, leerErrorOAuth } from '../../features/reservas/persistenciaFlow'
import { mensajeDeErrorOAuth } from '../../features/reservas/mensajes'

// Filas del menú burger (secciones y cuenta, mismo dibujo).
const FILA_MENU = 'flex items-center gap-3 py-4 px-[18px] rounded-2xl border border-white/10 bg-white/[0.04] mb-2.5 cursor-pointer text-left'
const ETIQUETA_MENU = 'text-[15px] font-semibold uppercase tracking-[0.02em] text-white font-display'

const SECTIONS = [
  { id: 'servicios', label: 'Playa & Servicios', icon: LayoutGrid },
  { id: 'mercado-playa', label: 'Mercado Playa', icon: UtensilsCrossed },
  { id: 'testimonios', label: 'Opiniones', icon: MessageSquare },
]

// Color de la barra del navegador en el celular (meta theme-color): el mismo
// del header en cada estado. Arriba de todo, sobre el hero oscuro, el ink-950.
const COLOR_HEADER = { oscuro: '#101A22', claro: '#F6F6F4', hero: '#0B1116' }

function pintarBarraNavegador(color) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta && meta.getAttribute('content') !== color) meta.setAttribute('content', color)
}

/**
 * El header de toda la web: la landing, Mi Prius, la carta de cada local,
 * /r/:codigo y /reservar.
 * - `solido`: sin el estado transparente de arriba de todo (páginas sin hero
 *   oscuro: la carta y /reservar). Se ve como el header scrolleado.
 * - `ocultarEnCompacto`: /reservar, donde en mobile y en pantallas bajas manda
 *   el stepper compacto (la página no scrollea; ver reservar.css).
 * - `forzarOscuro`: /reservar, siempre en el estado oscuro sobre la foto (no
 *   cambia a claro ni a transparente).
 * - `bajo`: Mi Prius y sus secciones, con el hero compacto en el celular:
 *   arriba de todo, el header mobile mide 64px en vez de 96px.
 * - `sinReserva`: Mi Prius y sus secciones, sin RESERVÁ (el que entra ahí ya
 *   está en el balneario).
 * Fuera de la landing, las secciones van a /#seccion y el logo a /.
 */
export default function Navbar({ solido = false, ocultarEnCompacto = false, forzarOscuro = false, bajo = false, sinReserva = false }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const enLanding = pathname === '/'
  // Reservas online apagadas (config_reservas_publicas.activo = false): RESERVÁ
  // sigue llevando a /reservar, que muestra "Próximamente" con salidas.
  const { activo: reservasActivas } = useReservasOnline()
  const [isOpen, setIsOpen] = useState(false)
  const [scrolledReal, setScrolled] = useState(false)
  const scrolled = solido || forzarOscuro || scrolledReal
  const [theme, setTheme] = useState('dark')
  // Mobile: la cuenta vive adentro del burger; el punto de "vínculo
  // pendiente" se muestra sobre el burger para que no se pierda.
  const { sesion, cuenta } = useCuentaCliente()
  const cuentaPendiente = !!sesion && cuenta?.vinculo === 'pendiente'
  // Vuelta de un "Ingresar" del navbar con error (canceló, alta cerrada…).
  // Si hay un flow de reserva guardado, el mensaje lo muestra el Paso 4.
  const [avisoLogin, setAvisoLogin] = useState(() => {
    const error = leerErrorOAuth()
    return error && !hayQueContinuar() ? mensajeDeErrorOAuth(error) : null
  })

  useEffect(() => {
    if (!avisoLogin) return
    const t = setTimeout(() => setAvisoLogin(null), 7000)
    return () => clearTimeout(t)
  }, [avisoLogin])

  // El header lee el atributo data-theme de la sección que tiene detrás
  // (seteado en LandingPage.jsx en cada bloque) para pasar de modo oscuro
  // a claro y viceversa a medida que se scrollea. Con scroll-behavior:smooth
  // global el navegador dispara muy pocos eventos "scroll" durante la
  // animación (a veces uno solo, lejos de la posición final), así que en
  // vez de atarnos a esos eventos usamos un loop de rAF que muestrea la
  // posición en cada frame mientras el componente está montado.
  useEffect(() => {
    let rafId
    let lastScrolled = null
    let lastTheme = null

    const sample = () => {
      const isScrolled = window.scrollY > 16
      const probeY = window.innerWidth < 768 ? 70 : 100
      let detectedTheme = 'dark'
      const el = document.elementFromPoint(window.innerWidth / 2, probeY)
      let node = el
      while (node) {
        if (node.getAttribute && node.getAttribute('data-theme')) {
          detectedTheme = node.getAttribute('data-theme')
          break
        }
        node = node.parentElement
      }
      if (isScrolled !== lastScrolled) {
        lastScrolled = isScrolled
        setScrolled(isScrolled)
      }
      if (detectedTheme !== lastTheme) {
        lastTheme = detectedTheme
        setTheme(detectedTheme)
      }
      rafId = requestAnimationFrame(sample)
    }

    rafId = requestAnimationFrame(sample)
    return () => cancelAnimationFrame(rafId)
  }, [])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const scrollToSection = (id) => {
    setIsOpen(false)
    if (!enLanding) {
      navigate(`/#${id}`)
      return
    }
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
  }

  const isDark = forzarOscuro || theme === 'dark'

  useEffect(() => {
    pintarBarraNavegador(!scrolled ? COLOR_HEADER.hero : isDark ? COLOR_HEADER.oscuro : COLOR_HEADER.claro)
  }, [scrolled, isDark])

  // RESERVÁ: /reservar (la reserva online en 3 pasos) o, con las reservas
  // online apagadas en la web (VITE_RESERVAS_ONLINE=off, producción), el
  // cotizador como antes de /reservar.
  const irAReservar = () => {
    if (RESERVAS_ONLINE) navigate('/reservar')
    else if (enLanding) scrollToSection('contacto')
    else navigate('/#contacto')
  }

  const irAlInicio = () => {
    if (enLanding) window.scrollTo({ top: 0, behavior: 'smooth' })
    else navigate('/')
  }
  const ocultar = ocultarEnCompacto ? ' navbar-oculto-compacto' : ''

  // --- Clases derivadas del estado (scrolled x theme), desktop ---
  const desktopInnerClass = !scrolled
    ? 'max-w-[1200px] h-[88px] bg-transparent border-transparent px-8'
    : isDark
      ? 'max-w-[1200px] h-[60px] bg-ink-900/85 border-transparent shadow-[0_0_20px_rgba(247,201,67,0.18),0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-lg px-6'
      : 'max-w-[1200px] h-[60px] bg-white/[0.78] border-line shadow-[0_10px_30px_rgba(24,36,45,0.08),0_2px_8px_rgba(24,36,45,0.04)] backdrop-blur-lg px-6'

  const desktopTextClass = !scrolled
    ? 'text-on-dark'
    : isDark ? 'text-on-dark' : 'text-strong'

  // Dorado del nav: gold-nav sobre oscuro/foto, gold-ink sobre el header claro.
  const desktopGoldClass = scrolled && !isDark ? 'text-gold-ink' : 'text-gold-nav'
  const desktopHoverClass = scrolled && !isDark ? 'hover:text-gold-ink' : ''

  const desktopPillClass = !scrolled
    ? 'bg-white/10 border-white/15'
    : isDark ? 'bg-ink-850 border-ink-700' : 'bg-white border-line'

  // --- Estilos del header mobile: flota transparente arriba de todo (estado
  // original, sin tocar) y solo adopta el tratamiento "sticky" (fondo, blur,
  // sombra) al scrollear. Un gradiente CSS no se puede animar suavemente
  // vía `transition` (background-image no es interpolable), así que en vez
  // de mutar un único fondo usamos dos capas fijas (una oscura, una clara)
  // apiladas y cruzamos su opacidad — eso sí es animable — para lograr un
  // fundido suave tanto al aparecer el fondo sticky como al cambiar de tema.
  const mobileLayerBase = {
    position: 'absolute',
    inset: 0,
    backdropFilter: `blur(${scrolled ? 18 : 0}px) saturate(160%)`,
    WebkitBackdropFilter: `blur(${scrolled ? 18 : 0}px) saturate(160%)`,
    transition: 'opacity 550ms ease, backdrop-filter 550ms ease',
  }
  const mobileDarkLayerStyle = {
    ...mobileLayerBase,
    opacity: scrolled && isDark ? 1 : 0,
    background: 'linear-gradient(to bottom, rgba(16,26,34,0.92), rgba(16,26,34,0.8))', // ink-900
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
  }
  const mobileLightLayerStyle = {
    ...mobileLayerBase,
    opacity: scrolled && !isDark ? 1 : 0,
    background: 'linear-gradient(to bottom, rgba(246,246,244,0.92), rgba(246,246,244,0.8))', // canvas
    borderBottom: '1px solid var(--line)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  }

  const mobileBurgerClass = !scrolled
    ? 'border-white/15 bg-white/10 text-white'
    : isDark
      ? 'border-ink-700 bg-ink-850 text-white'
      : 'border-line bg-white text-strong'

  return (
    <>
      {/* ===== Desktop / Tablet ===== */}
      <header data-navbar className={`hidden md:block fixed z-50 left-0 right-0 mx-auto top-4 px-8 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]${ocultar}`}>
        <div className={`mx-auto relative grid grid-cols-[1fr_auto_1fr] items-center gap-4 border transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full ${desktopInnerClass}`}>

          <button
            onClick={irAlInicio}
            className="justify-self-start bg-transparent px-0 inline-flex items-center justify-center cursor-pointer"
          >
            <img
              src={scrolled ? '/images/prius-icon.png' : '/images/prius-logo-white.png'}
              alt="Prius Playa Grande"
              className="w-auto object-contain transition-all duration-500 ease-out"
              style={{ height: scrolled ? 44 : 80 }}
            />
          </button>

          {/* Grilla 1fr · auto · 1fr: la navegación queda centrada en el
              header (como en producción) mientras el grupo de la derecha entra
              en su mitad; si no entra (768–1023px, o el chip de cuenta con
              nombre y unidad), la columna de la derecha crece y la navegación
              se corre solo lo necesario. Nunca se pisan. */}
          <nav className="flex items-center justify-center gap-1 lg:gap-2 transition-all duration-700">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon
              return (
                <button
                  key={sec.id}
                  onClick={() => scrollToSection(sec.id)}
                  className={`nav-link flex items-center gap-2 px-2 lg:px-4 py-2 whitespace-nowrap text-[11px] lg:text-[12px] 2xl:text-[13px] cursor-pointer ${desktopTextClass} ${desktopHoverClass}`}
                >
                  <Icon size={14} className={`shrink-0 ${desktopGoldClass}`} />
                  <span>{sec.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="justify-self-end flex items-center gap-3" data-grupo-derecha>
            {!sinReserva && (
              <button
                onClick={irAReservar}
                data-reserva-navbar
                className="btn-primary h-9 2xl:h-10 py-0 px-5 2xl:px-7 text-[11px] 2xl:text-xs shadow-lg active:scale-95"
              >
                RESERVÁ
                {RESERVAS_ONLINE && reservasActivas === false && <PildoraProximamente />}
              </button>
            )}
            {/* Fase 6B: cuenta del cliente, último elemento del header. */}
            <ChipCuenta variante="desktop" alinear="derecha" claseBoton={`${desktopPillClass} ${desktopTextClass}`} />
          </div>
        </div>
      </header>

      {/* ===== Mobile ===== */}
      <header
        data-navbar
        className={`md:hidden fixed inset-x-0 top-0 z-50 box-border transition-[height] duration-500 ease-out ${scrolled || bajo ? 'h-16' : 'h-24'}${ocultar}`}
      >
        <div style={mobileDarkLayerStyle} />
        <div style={mobileLightLayerStyle} />

        <div className="relative h-full flex items-center justify-between gap-3 px-4 sm:px-6">
          <button
            onClick={irAlInicio}
            className="shrink-0 bg-transparent px-0 inline-flex items-center justify-center cursor-pointer"
          >
            <img
              src={scrolled ? '/images/prius-icon.png' : '/images/prius-logo-white.png'}
              alt="Prius Playa Grande"
              className="w-auto object-contain transition-all duration-500 ease-out"
              style={{ height: scrolled ? 36 : bajo ? 48 : 64 }}
            />
          </button>

          {/* RESERVÁ siempre a la vista; la cuenta va adentro del burger. */}
          <div className="flex items-center gap-2 shrink-0" data-grupo-derecha>
            {!sinReserva && (
              <button
                onClick={irAReservar}
                data-reserva-navbar
                className="btn-primary h-10 py-0 px-4 min-[380px]:px-5 text-[11px] shadow-lg active:scale-95"
              >
                RESERVÁ
                {RESERVAS_ONLINE && reservasActivas === false && <PildoraProximamente />}
              </button>
            )}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`relative flex items-center justify-center size-11 rounded-full border cursor-pointer transition-colors duration-400 ${mobileBurgerClass}`}
              aria-label="Menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={18} /> : <Menu size={18} />}
              {cuentaPendiente && !isOpen && <PuntoAviso anillo={scrolled && !isDark ? 'ring-white' : 'ring-ink-900'} />}
            </button>
          </div>
        </div>
      </header>

      {avisoLogin && (
        <div
          role="status"
          className="fixed z-[60] left-1/2 -translate-x-1/2 top-24 md:top-28 w-[calc(100%-32px)] max-w-md bg-white text-strong text-xs leading-relaxed rounded-2xl border border-line shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] px-4 py-3 flex items-start justify-between gap-3 animate-premium-fade"
        >
          <span>{avisoLogin}</span>
          <button type="button" onClick={() => setAvisoLogin(null)} aria-label="Cerrar aviso" className="shrink-0 text-faint hover:text-strong cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Menú Mobile Fullscreen */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-[45] bg-ink-900/[0.96] backdrop-blur-md flex flex-col overflow-y-auto overscroll-contain pt-[88px] px-[22px] pb-8 box-border animate-premium-fade">
          <span className="kicker mb-4">
            Navegación
          </span>

          <div className="flex flex-col">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon
              return (
                <button
                  key={sec.id}
                  onClick={() => scrollToSection(sec.id)}
                  className={FILA_MENU}
                >
                  <Icon size={16} className="text-gold-nav shrink-0" />
                  <span className={ETIQUETA_MENU}>
                    {sec.label}
                  </span>
                </button>
              )
            })}
          </div>

          <ChipCuenta variante="menu" claseFila={FILA_MENU} claseEtiqueta={ETIQUETA_MENU} alNavegar={() => setIsOpen(false)} />

        </div>
      )}
    </>
  )
}
