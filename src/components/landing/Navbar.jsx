import { useState, useEffect } from 'react'
import {
  Menu,
  X,
  LayoutGrid,
  Calendar,
  MessageSquare,
} from 'lucide-react'
import ChipCuenta from '../../features/cuenta/ChipCuenta'
import { hayQueContinuar, leerErrorOAuth } from '../../features/reservas/persistenciaFlow'
import { mensajeDeErrorOAuth } from '../../features/reservas/mensajes'

const SECTIONS = [
  { id: 'servicios', label: 'Playa & Servicios', icon: LayoutGrid },
  { id: 'eventos', label: 'Salón de Eventos', icon: Calendar },
  { id: 'testimonios', label: 'Opiniones', icon: MessageSquare },
]

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [theme, setTheme] = useState('dark')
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
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
  }

  const isDark = theme === 'dark'

  // --- Clases derivadas del estado (scrolled x theme), desktop ---
  const desktopInnerClass = !scrolled
    ? 'max-w-[1200px] h-[88px] bg-transparent border-transparent px-8'
    : isDark
      ? 'max-w-[1200px] h-[60px] bg-neutral-950/85 border-transparent shadow-[0_0_20px_rgba(242,202,80,0.18),0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-lg px-6'
      : 'max-w-[1200px] h-[60px] bg-white/[0.78] border-black/[0.08] shadow-[0_10px_30px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-lg px-6'

  const desktopTextClass = !scrolled
    ? 'text-white/85'
    : isDark ? 'text-white/80' : 'text-black/65'

  const desktopPillClass = !scrolled
    ? 'bg-white/10 border-white/15'
    : isDark ? 'bg-white/5 border-white/10' : 'bg-black/[0.04] border-black/10'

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
    background: 'linear-gradient(to bottom, rgba(10,10,10,0.92), rgba(10,10,10,0.8))',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
  }
  const mobileLightLayerStyle = {
    ...mobileLayerBase,
    opacity: scrolled && !isDark ? 1 : 0,
    background: 'linear-gradient(to bottom, rgba(249,249,249,0.92), rgba(249,249,249,0.8))',
    borderBottom: '1px solid rgba(0,0,0,0.06)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  }

  const mobileBurgerClass = !scrolled
    ? 'border-white/15 bg-white/10 text-white'
    : isDark
      ? 'border-white/[0.12] bg-white/[0.08] text-white'
      : 'border-black/10 bg-black/5 text-black'

  return (
    <>
      {/* ===== Desktop / Tablet ===== */}
      <header className="hidden md:block fixed z-50 left-0 right-0 mx-auto top-4 px-8 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]">
        <div className={`mx-auto relative grid grid-cols-[1fr_auto_1fr] items-center gap-4 border transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full ${desktopInnerClass}`}>

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="justify-self-start bg-transparent px-0 inline-flex items-center justify-center cursor-pointer"
          >
            <img
              src={scrolled ? '/images/prius-icon.png' : '/images/prius-logo-white.png'}
              alt="Prius Playa Grande"
              className="w-auto object-contain transition-all duration-500 ease-out"
              style={{ height: scrolled ? 34 : 62 }}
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
                  className={`flex items-center gap-2 px-2 lg:px-4 py-2 whitespace-nowrap text-[10px] 2xl:text-xs font-bold tracking-[0.15em] uppercase cursor-pointer transition-colors duration-400 hover:text-gold ${desktopTextClass}`}
                >
                  <Icon size={12} className="text-gold shrink-0" />
                  <span>{sec.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="justify-self-end flex items-center gap-3" data-grupo-derecha>
            <button
              onClick={() => scrollToSection('contacto')}
              data-reserva-navbar
              className="h-9 2xl:h-10 cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-full px-5 2xl:px-7 text-[10px] 2xl:text-xs font-bold uppercase tracking-wider transition-all duration-500 bg-gold text-prius-black hover:bg-gold-hover shadow-lg font-display active:scale-95"
            >
              RESERVÁ
            </button>
            {/* Fase 6B: cuenta del cliente, último elemento del header. */}
            <ChipCuenta variante="desktop" alinear="derecha" claseBoton={`${desktopPillClass} ${desktopTextClass}`} />
          </div>
        </div>
      </header>

      {/* ===== Mobile ===== */}
      <header
        className={`md:hidden fixed inset-x-0 top-0 z-50 box-border transition-[height] duration-500 ease-out ${scrolled ? 'h-16' : 'h-24'}`}
      >
        <div style={mobileDarkLayerStyle} />
        <div style={mobileLightLayerStyle} />

        <div className="relative h-full flex items-center justify-between gap-3 px-8">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="shrink-0 bg-transparent px-0 inline-flex items-center justify-center cursor-pointer"
          >
            <img
              src={scrolled ? '/images/prius-icon.png' : '/images/prius-logo-white.png'}
              alt="Prius Playa Grande"
              className="w-auto object-contain transition-all duration-500 ease-out"
              style={{ height: scrolled ? 36 : 58 }}
            />
          </button>

          {/* RESERVÁ y la cuenta siempre a la vista, afuera del burger. */}
          <div className="flex items-center gap-2 shrink-0" data-grupo-derecha>
            <button
              onClick={() => scrollToSection('contacto')}
              data-reserva-navbar
              className="h-10 cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-full px-4 min-[380px]:px-5 text-[10px] font-bold uppercase tracking-wider bg-gold text-prius-black hover:bg-gold-hover shadow-lg font-display active:scale-95"
            >
              RESERVÁ
            </button>
            <ChipCuenta variante="mobile" claseBoton={mobileBurgerClass} />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`flex items-center justify-center size-11 rounded-full border cursor-pointer transition-colors duration-400 ${mobileBurgerClass}`}
              aria-label="Menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {avisoLogin && (
        <div
          role="status"
          className="fixed z-[60] left-1/2 -translate-x-1/2 top-24 md:top-28 w-[calc(100%-32px)] max-w-md bg-white text-prius-black text-xs leading-relaxed rounded-2xl border border-hairline shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] px-4 py-3 flex items-start justify-between gap-3 animate-premium-fade"
        >
          <span>{avisoLogin}</span>
          <button type="button" onClick={() => setAvisoLogin(null)} aria-label="Cerrar aviso" className="shrink-0 text-prius-black/50 hover:text-prius-black cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Menú Mobile Fullscreen */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-[45] bg-neutral-950/[0.96] backdrop-blur-md flex flex-col pt-[88px] px-[22px] pb-8 box-border animate-premium-fade">
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-gold font-display mb-4 block">
            Navegación
          </span>

          <div className="flex flex-col">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon
              return (
                <button
                  key={sec.id}
                  onClick={() => scrollToSection(sec.id)}
                  className="flex items-center gap-3 py-4 px-[18px] rounded-2xl border border-white/[0.06] bg-white/[0.03] mb-2.5 cursor-pointer"
                >
                  <Icon size={16} className="text-gold shrink-0" />
                  <span className="text-[15px] font-bold uppercase tracking-wide text-white font-display">
                    {sec.label}
                  </span>
                </button>
              )
            })}
          </div>

        </div>
      )}
    </>
  )
}
