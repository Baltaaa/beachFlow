import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Instagram, Sparkles } from 'lucide-react'
import LogoMercado from './LogoMercado'
import { useLocales } from '../../features/pedidos/hooks'
import { INSTAGRAM_MERCADO, MOSTRAR_FIRMA_SOCIOS, destinoCarta } from './datosMercado'

// Mercado Playa (12/2026): la propuesta gastronómica nueva en la esquina donde
// funcionaba el Salón de Eventos. Misma estructura que la sección anterior
// ("Eventos con sello Prius"): encabezado, tarjeta grande y tres tarjetas.
// Colores propios (celeste y bordó), sin el dorado de Prius salvo la firma.
// El nombre se ve una sola vez: el logo de la tarjeta grande.
// Fotos del local (scripts/imagenes/mercado.mjs): WebP en varios anchos.

const foto = (nombre, anchos) => ({
  src: `/images/mercado/${nombre}-${anchos[0]}.webp`,
  srcSet: anchos.map((w) => `/images/mercado/${nombre}-${w}.webp ${w}w`).join(', '),
})

const PRINCIPAL = foto('mercado-principal', [800, 1400, 2268])

// Rayas bordó y blancas, como sus bolsas (solo CSS).
const RAYAS = { backgroundImage: 'repeating-linear-gradient(90deg, #620B1E 0 14px, #FFFFFF 14px 28px)' }

const TARJETAS = [
  {
    ...foto('mercado-frituras', [480, 800]),
    alt: 'Redes de pesca colgadas y el cartel "Pedir aquí: rabas, croquetas, papas bravas"',
    badge: 'Frituras',
    antetitulo: 'Para compartir',
    titulo: 'Rabas, croquetas y papas bravas',
    texto: 'Croquetas de mortadela con bechamel y parmesano, rabas y papas bravas recién salidas de la cocina.',
  },
  {
    ...foto('mercado-bocadillos', [480, 800]),
    alt: 'Carteles "Come y bebe, la vida es breve" y "Tortillas, arroces" debajo de las redes',
    badge: 'Bocadillos',
    antetitulo: 'En pan de focaccia',
    titulo: 'De carne, pollo o atún',
    texto: 'Bocadillos para comer en la arena, y el bocata de calamar para los que no negocian.',
  },
  {
    ...foto('mercado-grab', [480, 800]),
    alt: 'Bolsa rayada bordó y blanca con el logo, para llevar a la carpa',
    badge: 'Grab & Go',
    antetitulo: 'Venís, pedís y te vas',
    titulo: 'Bebidas frías para la carpa',
    texto: 'Limonada, soda de hibisco, sangría y cerveza bien fría, listas para llevar.',
  },
]

function LinkCarta({ destino, className, children, ...resto }) {
  if (destino.interno) {
    return (
      <Link to={destino.a} className={className} data-ver-carta="interno" {...resto}>
        {children}
      </Link>
    )
  }
  return (
    <a href={destino.a} target="_blank" rel="noopener noreferrer" className={className} data-ver-carta="fudo" {...resto}>
      {children}
    </a>
  )
}

export default function MercadoPlaya() {
  const { locales } = useLocales()
  const destino = destinoCarta(locales)

  return (
    <section
      className="min-h-screen flex flex-col justify-center pt-20 pb-24 3xl:pt-32 3xl:pb-36 px-margin-mobile sm:px-6 lg:px-margin-desktop bg-mercado-celeste text-mercado-bordo relative overflow-hidden"
      aria-labelledby="titulo-mercado-playa"
      data-seccion-mercado
    >
      {/* Ancla vieja: los links a #eventos siguen llegando acá. */}
      <span id="eventos" className="absolute top-0 left-0" aria-hidden="true" />

      {/* Corte limpio con las secciones de arriba y de abajo: una franja fina de rayas. */}
      <div className="absolute inset-x-0 top-0 h-2.5 z-10" style={RAYAS} aria-hidden="true" data-rayas-borde="arriba" />
      <div className="absolute inset-x-0 bottom-0 h-2.5 z-10" style={RAYAS} aria-hidden="true" data-rayas-borde="abajo" />

      <div className="absolute top-10 right-10 w-[500px] h-[500px] bg-white/30 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-10 left-10 w-[600px] h-[600px] bg-white/20 rounded-full blur-[160px] pointer-events-none z-0" />

      {/* El pulpo de su gráfica, asomando a la derecha del encabezado. Nunca
          detrás de texto: en mobile el título va centrado y no se muestra. */}
      <img
        src="/images/mercado/mercado-pulpo.webp"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="hidden md:block absolute top-2 -right-20 lg:-right-12 w-[300px] lg:w-[360px] 3xl:w-[480px] opacity-[0.14] pointer-events-none select-none z-0 rotate-[8deg]"
        data-pulpo
      />

      <div className="max-w-[1200px] 3xl:max-w-[1990px] mx-auto w-full relative z-10">
        <div className="max-w-[1240px] 3xl:max-w-[1200px] mx-auto flex flex-col gap-10 3xl:gap-16">

          <div className="text-center md:text-left">
            <span className="font-mono font-bold text-[11px] 3xl:text-xs uppercase tracking-[0.14em] text-mercado-bordo flex justify-center md:justify-start mb-2">
              Nuevo en la esquina de Playa Grande
            </span>
            <h2 id="titulo-mercado-playa" className="h2-section text-3xl md:text-5xl 3xl:text-7xl text-mercado-bordo leading-tight uppercase">
              Fácil, rico y rápido.
            </h2>
            <p className="mt-2 text-[11px] 3xl:text-xs font-semibold uppercase tracking-[0.11em] text-mercado-bordo/85 flex items-center justify-center md:justify-start gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
              Un espacio de Prius Playa Grande
            </p>
          </div>

          {/* TARJETA GRANDE: la foto del local de fondo y el texto sobre celeste */}
          <div className="relative w-full min-h-[420px] sm:min-h-[480px] 3xl:min-h-[580px] rounded-3xl 3xl:rounded-[36px] overflow-hidden border border-mercado-bordo/20 bg-white group flex flex-col justify-between p-6 sm:p-12 3xl:p-20 shadow-2xl transition-all duration-500">

            <div className="absolute inset-0 z-0 overflow-hidden">
              <img
                src={PRINCIPAL.src}
                srcSet={PRINCIPAL.srcSet}
                sizes="(min-width: 1280px) 1200px, 100vw"
                alt="Redes de pesca colgadas del techo y los carteles de pedido sobre las cocinas"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-[center_70%] group-hover:scale-105 transition-transform duration-700"
              />
              {/* Celeste sólido donde va el texto (contraste AA del bordó) y la foto a la vista del otro lado. */}
              <div className="absolute inset-0 bg-gradient-to-t from-mercado-celeste via-mercado-celeste/95 via-75% to-mercado-celeste/55 md:hidden" />
              <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-mercado-celeste via-mercado-celeste/95 to-mercado-celeste/0" />
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 bg-mercado-bordo px-3.5 py-1.5 3xl:px-6 3xl:py-2.5 rounded-full text-[11px] 3xl:text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-md">
                <Sparkles size={13} strokeWidth={2.5} />
                Cocinas a la vista
              </span>
              <span className="hidden sm:inline-block font-mono text-[11px] 3xl:text-xs font-bold uppercase tracking-[0.11em] text-mercado-bordo bg-mercado-celeste/90 rounded-full px-3 py-1">
                Playa Grande · Balneario 7
              </span>
            </div>

            <div className="relative z-10 max-w-2xl my-6">
              <h3 className="text-[36px] sm:text-[52px] md:text-[62px] 3xl:text-[84px] font-semibold tracking-[-0.04em] leading-none text-mercado-bordo font-display uppercase mb-5">
                <LogoMercado className="block h-[120px] sm:h-[150px] md:h-[170px] 3xl:h-[220px] w-auto object-contain" />
              </h3>
              <p className="text-mercado-bordo text-sm md:text-base 3xl:text-xl leading-relaxed max-w-xl font-medium">
                Para que no pierdas ni un minuto de sol. Cocinas a la vista, platos para compartir y bebidas frías: venís, pedís y te vas.
              </p>
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-5 border-t border-mercado-bordo/25">
              <LinkCarta
                destino={destino}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-mercado-bordo hover:bg-mercado-bordo-700 text-white font-bold text-xs 3xl:text-sm uppercase tracking-[0.09em] px-7 3xl:px-10 py-3.5 3xl:py-4 shadow-lg transition-colors"
              >
                <span>Ver la carta</span>
                {destino.interno ? <ArrowRight size={15} /> : <ArrowUpRight size={15} />}
              </LinkCarta>

              <a
                href={INSTAGRAM_MERCADO}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-mercado-bordo text-mercado-bordo hover:bg-mercado-bordo hover:text-white font-bold text-xs 3xl:text-sm uppercase tracking-[0.09em] px-6 3xl:px-9 py-3 3xl:py-3.5 transition-colors"
              >
                <Instagram size={15} />
                <span>Seguilos en Instagram</span>
              </a>
            </div>
          </div>

          {/* Franja de rayas bordó y blancas, como sus bolsas (solo CSS). */}
          <div className="w-full h-2 rounded-full my-1" style={RAYAS} aria-hidden="true" data-rayas-mercado />

          {/* 3 TARJETAS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 3xl:gap-8">
            {TARJETAS.map((t) => (
              <div
                key={t.badge}
                className="bg-white border border-mercado-bordo/15 rounded-[20px] 3xl:rounded-3xl overflow-hidden group card-hover hover:border-mercado-bordo/50 flex flex-col justify-between h-full"
                data-tarjeta-mercado={t.badge}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-mercado-crema border-b border-mercado-bordo/10">
                  <img
                    src={t.src}
                    srcSet={t.srcSet}
                    sizes="(min-width: 768px) 400px, 100vw"
                    alt={t.alt}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span className="bg-mercado-bordo text-white text-[11px] 3xl:text-xs font-extrabold uppercase tracking-[0.09em] px-3.5 py-1.5 rounded-full">
                      {t.badge}
                    </span>
                  </div>
                </div>

                <div className="p-6 3xl:p-8 flex flex-col justify-between flex-1">
                  <div>
                    <span className="font-mono text-[11px] 3xl:text-xs font-bold text-mercado-bordo/85 uppercase tracking-[0.11em] mb-1 block">
                      {t.antetitulo}
                    </span>
                    <h3 className="text-base md:text-lg 3xl:text-xl font-semibold tracking-[-0.02em] text-mercado-bordo leading-snug mb-2 font-display uppercase">
                      {t.titulo}
                    </h3>
                    <p className="text-xs 3xl:text-sm text-mercado-bordo/90 leading-relaxed">{t.texto}</p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-mercado-bordo/15 flex items-center justify-between">
                    <LinkCarta
                      destino={destino}
                      className="inline-flex items-center gap-1.5 text-mercado-bordo hover:text-mercado-bordo-700 text-[11px] 3xl:text-xs font-extrabold uppercase tracking-[0.09em]"
                      aria-label={`Ver la carta de Mercado Playa: ${t.badge}`}
                    >
                      <span>Ver carta</span>
                      <ArrowRight size={13} />
                    </LinkCarta>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {MOSTRAR_FIRMA_SOCIOS && (
            <p className="font-mono text-[11px] uppercase tracking-[0.11em] text-mercado-bordo/85 text-center" data-firma-socios>
              Mercado Playa · Prius + Barrabrava
            </p>
          )}

        </div>
      </div>
    </section>
  )
}
