import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import LogoLocal from '../../features/pedidos/LogoLocal'
import { MARCA_LOCAL } from '../../features/pedidos/marcaLocal'
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Maximize2,
  X,
  Loader2,
} from 'lucide-react'

// Cada "sector" agrupa varias fotos bajo un mismo servicio. La card de portada
// abre la galería interna del sector (con su propia navegación prev/next).
const SECTORS = [
  {
    id: 'carpas',
    label: 'Carpas & Sombrillas',
    tagline: 'Estructuras premium con lona náutica frente al mar.',
    cover: '/images/carpas-amigos.webp',
    images: [
      { src: '/images/carpas-amigos.webp', title: 'Living Familiar', desc: 'Espacios amplios y cómodos para disfrutar con la mejor compañía.' },
      { src: '/images/carpas-exterior-reposeras.webp', title: 'Carpas Espaciosas', desc: 'Estructuras de madera premium con lona náutica de máxima protección UV.' },
      { src: '/images/carpas-sombrillas-5.webp', title: 'Sombrillas Exclusivas', desc: 'Disfrutá de la brisa marina en nuestro sector exclusivo de sombrillas.' },
      { src: '/images/carpas-sombrillas-4.webp', title: 'Relax Frente al Mar', desc: 'Con o sin companía, tu espacio de relax esta asegurado' },
      { src: '/images/carpas-reposeras-2.webp', title: 'Reposeras Ergonómicas', desc: 'Mobiliario exterior de alta gama diseñado para un descanso absoluto.' },
      { src: '/images/carpas-pasillo-6.webp', title: 'Pasillos de Carpas', desc: 'Pasillos amplios, limpios y perfectamente mantenidos para un tránsito cómodo.' },
      { src: '/images/carpas-sombrillas-mar.webp', title: 'Sonrisas frente al Mar', desc: 'Tu lugar donde la vas a pasar bien todo el verano' },
      { src: '/images/carpas-grupo-risas.webp', title: 'Entre Amigos', desc: 'Risas aseguradas entre amigos' },
      { src: '/images/carpas-paseo-arena.webp', title: 'Espacios Amplios', desc: 'Pasillos amplios y espaciosos' },
      { src: '/images/carpas-familia-calidez.webp', title: 'Calidez Familiar', desc: 'Amplitud, ambiente familiar y calidez, nos identifican' },
    ],
  },
  {
    id: 'gastronomia',
    label: 'Gastronomía',
    tagline: 'Platos, tragos y algo rico al paso, frente al mar.',
    cover: '/images/gastronomia-platos.webp',
    images: [
      // Mercado Playa (12/2026) ocupa el lugar del salón; `link` agrega un botón en la ficha.
      { src: '/images/mercado/mercado-principal-1400.webp', title: 'Mercado Playa', desc: 'Cocinas a la vista. Venís, pedís y te vas.', link: { a: '#mercado-playa', texto: 'Conocé Mercado Playa' } },
      { src: '/images/gastronomia-platos.webp', title: 'Platos Seleccionados', desc: 'Exquisita propuesta gastronómica con ensaladas frescas, ingredientes premium y platos de estación servidos frente al mar.' },
      { src: '/images/gastronomia-trago-mar.webp', title: 'Tu Trago Junto al Mar', desc: 'Tomate un descanso y disfruta tu trago favorito junto al mar' },
      { src: '/images/gastronomia-amigos.webp', title: 'Momentos Compartidos', desc: 'Disfrutá de un almuerzo distendido con amigos, tragos frescos y la mejor energía de Playa Grande.' },
      { src: '/images/gastronomia-charla.webp', title: 'Tardes de Encuentro', desc: 'Charlas inolvidables acompañadas de cervezas artesanales y una vista inigualable de la costa.' },
      { src: '/images/gastronomia-barra.webp', title: 'Barra de tragos', desc: 'Tragos frescos con y sin alcohol servidos con la calidez que caracteriza a nuestro equipo.' },
      { src: '/images/gastronomia-atencion.webp', title: 'Atencion personalizada', desc: 'Camareros capacitados para brindarles una excelente experiencia.' },
      // La Boyita: sin foto propia todavía, el logo sobre su verde (`tile`).
      { tile: 'laboyita', title: 'La Boyita Café', desc: 'Café de especialidad, desayunos y algo rico al paso, a metros de tu carpa.', link: { a: '/mi-prius', texto: 'Pedir desde Mi Prius' } },
    ],
  },
  {
    id: 'pileta',
    label: 'Pileta & Solárium',
    tagline: 'Pileta y solárium con vista al mar.',
    cover: '/images/instalaciones-solarium.webp',
    images: [
      { src: '/images/instalaciones-solarium.webp', title: 'Solárium & Pileta', desc: 'Espectacular vista panorámica desde nuestro solárium equipado con camastros y pileta.' },
      { src: '/images/piletaService.webp', title: 'Espejo de Agua', desc: 'Pileta que se funde visualmente con el horizonte costero.' },
      { src: '/images/prius7.webp', title: 'Deck Exclusivo', desc: 'Solárium exclusivo equipado con camastros acolchados premium.' },
      { src: '/images/pileta-vista-2.webp', title: 'Vista al Mar', desc: 'Disfrutá de la pileta con el Atlántico como telón de fondo.' },
      { src: '/images/pileta-vista-3.webp', title: 'Solárium Panorámico', desc: 'Camastros y espacio de relax con vista abierta al mar.' },
      { src: '/images/pileta-vista-4.webp', title: 'Pileta', desc: 'Nuestra pileta, lista para disfrutar en cualquier momento del día.' },
      { src: '/images/pileta-mates-solarium.webp', title: 'Mates en el Solárium', desc: 'Unos Mates en el Solarium, es siempre un buen plan!' },
      { src: '/images/pileta-amigos-pileta.webp', title: 'Amigos en la Pileta', desc: 'Venís a disfrutar con tu familia y te hacés amigos!' },
      { src: '/images/pileta-aguas-cristalinas.webp', title: 'Aguas Cristalinas', desc: 'Aguas cristalinas, brisa marina y el mejor clima para desenchufarte.' },
      { src: '/images/pileta-refugio-familiar.webp', title: 'Refugio Familiar', desc: 'El refugio perfecto para refrescarte y compartir en familia.' },
      { src: '/images/pileta-oasis-frescura.webp', title: 'Oasis de Frescura', desc: 'Sumale un oasis de frescura a tus días de playa.' },
      { src: '/images/pileta-tardes-agua.webp', title: 'Tardes Junto al Agua', desc: 'Viví tardes inolvidables junto al agua, a pasos del mar.' },
      { src: '/images/pileta-calma-verano.webp', title: 'Calma Absoluta', desc: 'Sumergite en la calma que te merecés este verano.' },
      { src: '/images/pileta-encuentro-relax.webp', title: 'Encuentro y Relax', desc: 'Tu lugar de encuentro con el sol y la relajación total.' },
    ],
  },
  {
    id: 'recreacion',
    label: 'Recreación & Club',
    tagline: 'Juegos y actividades al aire libre para toda la familia.',
    cover: '/images/prius5.webp',
    images: [
      { src: '/images/prius5.webp', title: 'Espacio de Recreación para Niños', desc: 'Un sector especialmente diseñado para que los más chicos se diviertan con juegos y actividades recreativas sobre la arena.' },
      { src: '/images/recreacion-metegol.webp', title: 'Metegol en la Arena', desc: 'Diversión clásica frente al mar con torneos de metegol para disfrutar en familia.' },
      { src: '/images/recreacion-talleres.webp', title: 'Talleres de Arte', desc: 'Espacio creativo para niños con talleres de collares, pulseras y manualidades guiadas.' },
      { src: '/images/recreacion-jenga.webp', title: 'Jenga Gigante', desc: 'Desafíos de destreza y risas aseguradas con nuestro jenga gigante en la playa.' },
      { src: '/images/recreacion-arte-arena.webp', title: 'Diversión sobre la Arena', desc: 'Más juegos y actividades recreativas para que los más chicos disfruten al aire libre.' },
    ],
  },
  {
    id: 'wellness',
    label: 'Wellness',
    tagline: 'Masajes, yoga y bienestar frente al Atlántico.',
    cover: '/images/wellness-masajes.webp',
    images: [
      { src: '/images/wellness-masajes.webp', title: 'Masajes Terapéuticos', desc: 'Sesiones de masajes descontracturantes y relajantes para renovar cuerpo y mente.' },
      { src: '/images/wellness-aquadance.webp', title: 'Aqua Dance', desc: 'Clases dinámicas y divertidas de aqua dance en nuestra pileta para todas las edades.' },
      { src: '/images/wellness-yoga.webp', title: 'Yoga Grupal', desc: 'Prácticas de yoga grupales sobre la arena para conectar con la respiración y el sonido del mar.' },
      { src: '/images/recreacion-surf.webp', title: 'Surf', desc: 'Disfrutá de las mejores olas de Playa Grande con tablas de surf de primer nivel.' },
      { src: '/images/wellness-relax-arena.webp', title: 'Cerca del mar', desc: 'La brisa de la orilla en buena companía.' },
    ],
  },
  {
    id: 'coworking',
    label: 'Coworking',
    tagline: 'Espacios de trabajo al aire libre frente al mar.',
    cover: '/images/coworking-deck.webp',
    images: [
      { src: '/images/coworking-deck.webp', title: 'Deck Principal', desc: 'Espacio de trabajo al aire libre sobre deck de madera noble, ideal para inspirarse frente al mar.' },
      { src: '/images/coworking-sala-1.webp', title: 'Coworking', desc: 'Espacio equipado con wifi y tomacorrientes.' },
      { src: '/images/coworking-oficina.webp', title: 'Coworking', desc: '¿Soñaste tu oficina en la playa?' },
    ],
  },
  {
    id: 'instalaciones',
    label: 'Instalaciones',
    tagline: 'Vestuarios, lockers y espacios renovados.',
    cover: '/images/instalaciones-paseo.webp',
    images: [
      { src: '/images/instalaciones-paseo.webp', title: 'Paseo Playa Grande', desc: 'Ubicación privilegiada en el corazón del paseo de Playa Grande, integrando diseño moderno y naturaleza costera.' },
      { src: '/images/instalaciones-banos-9.webp', title: 'Baños Renovados', desc: 'Baños modernos, limpios y equipados con todo lo necesario para tu comodidad.' },
      { src: '/images/gallery_1400392.webp', title: 'Vestuarios & Duchas', desc: 'Higiene, confort y privacidad en instalaciones totalmente renovadas.' },
      { src: '/images/cabinas.webp', title: 'Cabinas', desc: 'Cabinas privadas y vestuarios exclusivos para cambiarse con total comodidad.' },
      { src: '/images/instalaciones-bebes-8.webp', title: 'Espacio para Bebés', desc: 'Cambiador y espacio adaptado para la comodidad de los más pequeños y sus familias.' },
      { src: '/images/instalaciones-lockers-7.webp', title: 'Lockers de Seguridad', desc: 'Tranquilidad absoluta para tus pertenencias con lockers privados y vestuarios de primer nivel.' },
    ],
  },
  {
    id: 'marcas',
    label: 'Marcas',
    tagline: 'Las marcas que confían en Prius Playa Grande.',
    cover: '/images/marca-banco-macro.webp',
    images: [
      { src: '/images/marca-banco-macro.webp', title: 'Banco Macro', desc: 'Banco Macro acompañó una jornada exclusiva junto a la pileta de Prius Playa Grande.' },
      { src: '/images/marca-hawk-sancor.webp', title: 'Hawk Group & Sancor Seguros', desc: 'Alianza estratégica con Hawk Group y Sancor Seguros en experiencias y beneficios exclusivos para sus socios y clientes.' },
      { src: '/images/marca-medife.webp', title: 'Medifé', desc: 'Medifé se sumó a nuestras propuestas de bienestar y salud durante el verano.' },
      { src: '/images/marca-dermaglos.webp', title: 'Dermaglós', desc: 'Dermaglós presente con una activación de cuidado solar y juegos para toda la familia.' },
      { src: '/images/marca-burger-king.webp', title: 'Burger King', desc: 'Activación de marca junto a Burger King, con un arco imponente que recibió a nuestros visitantes en la playa.' },
      { src: '/images/marca-santa-julia.webp', title: 'Santa Julia', desc: 'Santa Julia brindó con nuestros visitantes en una experiencia de coctelería frente al mar.' },
      { src: '/images/marca-vea.webp', title: 'Vea', desc: 'Vea se sumó con una jornada de actividades y sorpresas para los más chicos en el espacio de playa.' },
      { src: '/images/marca-cencosud.webp', title: 'Cencosud', desc: 'Activación de la Tarjeta Cencosud junto a Vea, con beneficios exclusivos para nuestros visitantes.' },
      { src: '/images/marca-antonio-banderas.webp', title: 'Antonio Banderas Fragrances', desc: 'Activación de Antonio Banderas Fragrances, con una experiencia exclusiva de su línea King of Seduction frente al mar.' },
      { src: '/images/marca-arredo.webp', title: 'Arredo', desc: 'Arredo acompañó la temporada vistiendo a nuestro equipo con su sello de diseño.' },
      { src: '/images/marca-taragui.webp', title: 'Taragüi', desc: 'Taragüi presente en la playa con una acción de marca y regalos para nuestros visitantes.' },
    ],
  },
]

function useModalNavigation(selectedIdx, setSelectedIdx, imageIdx, setImageIdx) {
  const sector = selectedIdx !== null ? SECTORS[selectedIdx] : null

  const close = () => setSelectedIdx(null)
  const next = () => {
    if (!sector) return
    setImageIdx((i) => (i + 1) % sector.images.length)
  }
  const prev = () => {
    if (!sector) return
    setImageIdx((i) => (i - 1 + sector.images.length) % sector.images.length)
  }

  return { sector, close, next, prev }
}

// La imagen del modal cambia de golpe si solo se anima al montar: si todavía
// no terminó de descargar, el fade corre "vacío" y la foto aparece de un
// salto cuando por fin carga. Este hook trackea el load real por src para
// mostrar un loader mientras tanto y recién ahí disparar el fade-in.
// Guarda QUÉ src terminó de cargar: al cambiar el src vuelve a "no cargada"
// sola, sin un efecto que haga setState.
function useImageLoaded(src) {
  const [cargada, setCargada] = useState(null)
  return [cargada === src, () => setCargada(src)]
}

// Foto de la galería, o un "tile" de marca (logo sobre el color del local)
// para lo que todavía no tiene foto (La Boyita).
function FotoGaleria({ image, onLoad, visible, className, altoLogo }) {
  if (image.tile) {
    const marca = MARCA_LOCAL[image.tile]
    return (
      <div
        className="w-full max-w-[640px] aspect-[4/3] max-h-full rounded-xl flex items-center justify-center"
        style={{ background: marca.tinta, color: marca.fondo }}
        data-tile-galeria={image.tile}
      >
        <LogoLocal local={{ id: image.tile, nombre: image.title }} alto={altoLogo} alt={image.title} />
      </div>
    )
  }
  return (
    <img
      key={image.src}
      src={image.src}
      alt={image.title}
      onLoad={onLoad}
      className={className}
      style={{ opacity: visible ? 1 : 0 }}
    />
  )
}

// Botón de la ficha (Mercado Playa baja a su sección; La Boyita va a Mi Prius).
function LinkFicha({ link, alCerrar }) {
  if (!link) return null
  const clase = 'inline-flex items-center gap-1.5 mt-5 min-h-[44px] text-[11px] 2xl:text-xs font-extrabold uppercase tracking-[0.09em] text-gold-ink hover:text-strong transition-colors'
  if (link.a.startsWith('#')) {
    return (
      <a
        href={link.a}
        className={clase}
        data-link-ficha={link.a}
        onClick={(e) => {
          e.preventDefault()
          alCerrar()
          setTimeout(() => document.getElementById(link.a.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
        }}
      >
        {link.texto} <ArrowRight size={14} />
      </a>
    )
  }
  return (
    <Link to={link.a} className={clase} data-link-ficha={link.a}>
      {link.texto} <ArrowRight size={14} />
    </Link>
  )
}

// --- Modal Desktop: layout lateral (imagen 65% / info 35%), coherente con el
// modal previo del sitio pero ahora navega dentro de la galería del sector.
function DesktopModal({ selectedIdx, setSelectedIdx, imageIdx, setImageIdx }) {
  const { sector, close, next, prev } = useModalNavigation(selectedIdx, setSelectedIdx, imageIdx, setImageIdx)
  const image = sector?.images[imageIdx]
  const [cargada, onLoad] = useImageLoaded(image?.src)
  const loaded = !!image?.tile || cargada
  if (!sector) return null

  return (
    <div
      className="hidden md:flex fixed inset-0 z-[9999] items-center justify-center p-6 bg-ink-950/85 backdrop-blur-md animate-premium-fade overflow-y-auto"
      onClick={close}
    >
      <div
        className="relative w-full max-w-[1200px] 2xl:max-w-[1400px] bg-surface rounded-3xl overflow-hidden flex shadow-[0_30px_80px_rgba(11,17,22,0.5),0_0_0_1px_rgba(255,255,255,0.06)] animate-premium-slide max-h-[90vh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={close}
          className="absolute top-4 right-4 z-30 p-2.5 bg-ink-950/80 hover:bg-gold hover:text-ink-950 text-white rounded-full border border-white/15 transition-all duration-200 cursor-pointer"
          aria-label="Cerrar"
        >
          <X size={20} />
        </button>

        <div className="w-[65%] bg-ink-900 relative h-[65vh] md:h-[70vh] 2xl:h-[75vh] flex items-center justify-center p-8 shrink-0">
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300"
            style={{ opacity: loaded ? 0 : 1 }}
          >
            <Loader2 size={30} className="animate-spin text-white/30" />
          </div>

          <FotoGaleria
            image={image}
            onLoad={onLoad}
            visible={loaded}
            altoLogo={150}
            className="max-w-full max-h-full object-contain rounded-xl shadow-xl transition-opacity duration-300 ease-out"
          />

          <button
            onClick={prev}
            aria-label="Anterior"
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2.5 bg-ink-950/70 hover:bg-gold hover:text-ink-950 text-white rounded-full border border-white/15 transition-all duration-200 cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={next}
            aria-label="Siguiente"
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2.5 bg-ink-950/70 hover:bg-gold hover:text-ink-950 text-white rounded-full border border-white/15 transition-all duration-200 cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>

          <span className="absolute bottom-4 left-4 bg-ink-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[11px] 2xl:text-xs font-bold uppercase tracking-[0.09em] text-gold-text border border-gold/30">
            {sector.label}
          </span>

          <div className="absolute bottom-4 right-4 flex gap-1.5">
            {sector.images.map((_, i) => (
              <button
                key={i}
                onClick={() => setImageIdx(i)}
                aria-label={`Ir a la foto ${i + 1}`}
                className="cursor-pointer transition-all duration-300"
                style={{
                  width: i === imageIdx ? 18 : 6,
                  height: 6,
                  borderRadius: 999,
                  background: i === imageIdx ? 'var(--gold-500)' : 'rgba(255,255,255,0.4)',
                }}
              />
            ))}
          </div>
        </div>

        <div className="w-[35%] p-10 flex flex-col justify-center bg-surface overflow-y-auto relative border-l border-line">
          <span className="kicker flex text-gold-ink 2xl:text-xs mb-3.5">
            Experiencia Prius &middot; {imageIdx + 1} / {sector.images.length}
          </span>
          <h3 className="text-2xl 2xl:text-[28px] font-semibold uppercase tracking-[-0.03em] text-heading font-display leading-tight mb-4">
            {image.title}
          </h3>
          <div className="h-[2px] bg-gold/40 w-16 mb-5" />
          <p className="text-sm 2xl:text-base text-body leading-relaxed">
            {image.desc}
          </p>
          <LinkFicha link={image.link} alCerrar={close} />
        </div>
      </div>
    </div>
  )
}

// --- Modal Mobile: hoja inferior fullscreen, imagen arriba con swipe táctil
// y ficha de texto abajo, siguiendo el patrón de bottom-sheet del rediseño.
function MobileModal({ selectedIdx, setSelectedIdx, imageIdx, setImageIdx }) {
  const { sector, close, next, prev } = useModalNavigation(selectedIdx, setSelectedIdx, imageIdx, setImageIdx)
  const touchX = useRef(0)
  const image = sector?.images[imageIdx]
  const [cargada, onLoad] = useImageLoaded(image?.src)
  const loaded = !!image?.tile || cargada

  if (!sector) return null

  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX }
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchX.current
    if (dx > 40) prev()
    else if (dx < -40) next()
  }

  return (
    <div className="flex md:hidden fixed inset-0 z-[9999] bg-ink-950/95 backdrop-blur-md flex-col animate-premium-fade">
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative w-full flex-1 min-h-0 bg-ink-900 flex items-center justify-center p-4"
      >
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300"
          style={{ opacity: loaded ? 0 : 1 }}
        >
          <Loader2 size={26} className="animate-spin text-white/30" />
        </div>

        <FotoGaleria
          image={image}
          onLoad={onLoad}
          visible={loaded}
          altoLogo={96}
          className="max-w-full max-h-full object-contain rounded-xl transition-opacity duration-300 ease-out"
        />

        <button
          onClick={close}
          aria-label="Cerrar"
          className="absolute top-4 right-4 p-2.5 bg-ink-950/80 text-white rounded-full border border-white/15 cursor-pointer"
        >
          <X size={18} />
        </button>
        <button
          onClick={prev}
          aria-label="Anterior"
          className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-ink-950/70 text-white rounded-full border border-white/15 cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          onClick={next}
          aria-label="Siguiente"
          className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-ink-950/70 text-white rounded-full border border-white/15 cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>

        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
          {sector.images.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === imageIdx ? 16 : 5,
                height: 5,
                borderRadius: 999,
                background: i === imageIdx ? 'var(--gold-500)' : 'rgba(255,255,255,0.4)',
                transition: 'all .25s',
              }}
            />
          ))}
        </div>
      </div>

      <div className="shrink-0 max-h-[40vh] bg-surface rounded-t-3xl -mt-4 p-6 flex flex-col overflow-y-auto shadow-[0_-8px_24px_rgba(0,0,0,0.2)] animate-premium-slide">
        <div className="w-9 h-1 rounded-full bg-line mx-auto mb-[18px]" />
        <span className="kicker flex text-gold-ink mb-2.5">
          {sector.label} &middot; {imageIdx + 1} / {sector.images.length}
        </span>
        <h3 className="text-lg font-semibold uppercase tracking-[-0.02em] text-heading font-display leading-tight mb-2.5">
          {image.title}
        </h3>
        <p className="text-[13px] text-body leading-relaxed">
          {image.desc}
        </p>
        <LinkFicha link={image.link} alCerrar={close} />
      </div>
    </div>
  )
}

// Mapeo de cada sector a su celda del bento grid (ver grid-template-areas
// en los contenedores desktop/mobile más abajo). "a" y "b" son los tiles
// ancla (2x2), el resto ocupa una sola celda o una franja angosta.
const SECTOR_AREA = {
  carpas: 'a',
  gastronomia: 'b',
  pileta: 'c',
  wellness: 'd',
  coworking: 'e',
  instalaciones: 'f',
  marcas: 'g',
  recreacion: 'h',
}

export default function Services() {
  const [selectedIdx, setSelectedIdx] = useState(null)
  const [imageIdx, setImageIdx] = useState(0)

  const openSector = (i) => {
    setSelectedIdx(i)
    setImageIdx(0)
  }

  useEffect(() => {
    document.body.style.overflow = selectedIdx !== null ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [selectedIdx])

  return (
    <section className="relative min-h-screen flex flex-col justify-center py-16 md:py-24 2xl:py-32 px-margin-mobile sm:px-6 lg:px-8 bg-canvas border-t border-line" id="servicios">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
      radial-gradient(ellipse 80% 50% at 90% 0%, rgba(247,201,67,0.5), transparent 90%)
    `
        }}
      />

      <div className="max-w-[1920px] 2xl:max-w-[2200px] mx-auto w-full relative z-10">

        <div className="max-w-[1200px] mx-auto md:px-6 mb-10 2xl:mb-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="kicker-light flex 2xl:text-xs mb-2">
              Estilo de Vida Prius
            </span>
            <h2 className="h2-section text-2xl md:text-4xl 3xl:text-6xl text-strong leading-none">
              Servicios <span className="text-gold-on-light font-bold">Exclusivos</span>
            </h2>
          </div>
          <div className='max-w-sm'>
            <p className="text-body text-xs md:text-sm 2xl:text-base leading-relaxed">
              Minimalismo estructural y confort absoluto diseñado al detalle para una experiencia de playa incomparable.
            </p>
          </div>
        </div>

        {/* --- Desktop / Tablet: bento grid asimétrico de sectores --- */}
        <div
          className="hidden md:grid gap-5 mx-auto py-6"
          style={{
            maxWidth: 1200,
            gridTemplateColumns: 'repeat(4, 1fr)',
            gridTemplateRows: 'repeat(4, 220px)',
            gridTemplateAreas: '"a a c d" "a a e d" "f g b b" "h g b b"',
          }}
        >
          {SECTORS.map((sector, i) => (
            <div
              key={sector.id}
              onClick={() => openSector(i)}
              style={{ gridArea: SECTOR_AREA[sector.id] }}
              className="group card-hover relative w-full h-full bg-ink-950 rounded-[20px] 2xl:rounded-3xl overflow-hidden shadow-[0_16px_35px_#18242D0A] cursor-pointer"
            >
              <img
                alt={sector.label}
                src={sector.cover}
                loading="lazy"
                className={
                  sector.lightTile
                    ? 'w-full h-full object-contain p-16 box-border bg-white'
                    : 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out'
                }
              />

              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  background: `linear-gradient(to top, rgba(11,17,22,0.97) 0%, rgba(11,17,22,0.9) 22%, rgba(11,17,22,0.62) 45%, transparent ${sector.id === 'carpas' || sector.id === 'gastronomia' ? 82 : 74}%)`,
                }}
              />

              <button
                onClick={(e) => { e.stopPropagation(); openSector(i) }}
                className="absolute top-4 right-4 z-10 p-2.5 bg-ink-950/60 backdrop-blur-md text-white hover:bg-gold hover:text-ink-950 rounded-full border border-white/15 transition-all duration-200 cursor-pointer shadow-md"
                title="Ampliar vista"
              >
                <Maximize2 size={13} />
              </button>

              <div className="absolute inset-x-0 bottom-0 p-7 2xl:p-8 z-10 flex flex-col justify-end">
                <h4 className="text-lg 2xl:text-xl font-semibold text-white uppercase tracking-[-0.02em] font-display mb-1.5 leading-snug drop-shadow-sm">
                  {sector.label}
                </h4>
                <p className="text-xs 2xl:text-sm text-on-dark leading-relaxed mb-4 drop-shadow-sm">
                  {sector.tagline}
                </p>

                <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] 2xl:text-xs font-extrabold text-gold-text uppercase tracking-[0.09em] transition-transform duration-300 group-hover:translate-x-1">
                    <span>VER GALERÍA</span>
                    <ArrowRight size={13} />
                  </span>
                  <span className="text-[11px] text-on-dark-muted font-semibold">{sector.images.length} fotos</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* --- Mobile chico (<sm): 1 columna, cards compactas tipo banner --- */}
        <div className="sm:hidden grid gap-3">
          {SECTORS.map((sector, i) => (
            <div
              key={sector.id}
              onClick={() => openSector(i)}
              style={{ height: 176 }}
              className="relative w-full rounded-[20px] overflow-hidden bg-ink-950 shadow-[0_16px_35px_#18242D0A] active:scale-[0.98] transition-transform duration-150 cursor-pointer"
            >
              <img
                alt={sector.label}
                src={sector.cover}
                loading="lazy"
                className={
                  sector.lightTile
                    ? 'w-full h-full object-contain p-8 box-border bg-white'
                    : 'w-full h-full object-cover'
                }
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />

              <button
                onClick={(e) => { e.stopPropagation(); openSector(i) }}
                className="absolute top-2.5 right-2.5 z-10 p-1.5 bg-ink-950/60 backdrop-blur-md text-white rounded-full border border-white/15"
              >
                <Maximize2 size={11} />
              </button>

              <div className="absolute inset-x-0 bottom-0 p-3.5">
                <h4 className="text-sm font-semibold text-white uppercase tracking-[-0.01em] font-display mb-1 leading-tight truncate">
                  {sector.label}
                </h4>
                <p className="text-[11px] text-on-dark leading-snug mb-2 line-clamp-2">
                  {sector.tagline}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-white/15">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-gold-text uppercase tracking-[0.09em]">
                    <span>VER GALERÍA</span>
                    <ArrowRight size={10} />
                  </span>
                  <span className="text-[11px] text-on-dark-muted font-semibold">{sector.images.length} fotos</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* --- Tablet chico (sm-md): bento grid de 2 columnas --- */}
        <div
          className="hidden sm:grid md:hidden gap-4"
          style={{
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: 'repeat(7, minmax(170px, auto))',
            gridTemplateAreas: '"a a" "a a" "b c" "d d" "e f" "g g" "h h"',
          }}
        >
          {SECTORS.map((sector, i) => (
            <div
              key={sector.id}
              onClick={() => openSector(i)}
              style={{ gridArea: SECTOR_AREA[sector.id] }}
              className="relative w-full h-full rounded-[20px] overflow-hidden bg-ink-950 shadow-[0_16px_35px_#18242D0A] active:scale-[0.98] transition-transform duration-150 cursor-pointer"
            >
              <img
                alt={sector.label}
                src={sector.cover}
                loading="lazy"
                className={
                  sector.lightTile
                    ? 'w-full h-full object-contain p-11 box-border bg-white'
                    : 'w-full h-full object-cover'
                }
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/35 to-transparent" />

              <button
                onClick={(e) => { e.stopPropagation(); openSector(i) }}
                className="absolute top-3.5 right-3.5 p-2 bg-ink-950/60 backdrop-blur-md text-white rounded-full border border-white/15"
              >
                <Maximize2 size={12} />
              </button>

              <div className="absolute inset-x-0 bottom-0 p-[18px]">
                <h4 className="text-base font-semibold text-white uppercase tracking-[-0.01em] font-display mb-1 leading-tight">
                  {sector.label}
                </h4>
                <p className="text-[11.5px] text-on-dark leading-tight mb-2.5">
                  {sector.tagline}
                </p>
                <div className="flex items-center justify-between pt-2.5 border-t border-white/15">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-gold-text uppercase tracking-[0.09em]">
                    <span>VER GALERÍA</span>
                    <ArrowRight size={11} />
                  </span>
                  <span className="text-[11px] text-on-dark-muted font-semibold">{sector.images.length} fotos</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {createPortal(
        <>
          <DesktopModal selectedIdx={selectedIdx} setSelectedIdx={setSelectedIdx} imageIdx={imageIdx} setImageIdx={setImageIdx} />
          <MobileModal selectedIdx={selectedIdx} setSelectedIdx={setSelectedIdx} imageIdx={imageIdx} setImageIdx={setImageIdx} />
        </>,
        document.body
      )}
    </section>
  )
}
