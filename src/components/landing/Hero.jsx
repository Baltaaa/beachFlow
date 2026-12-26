import { ArrowUpRight, Sparkles, Check } from 'lucide-react'

export default function Hero() {
  const scrollToSection = (id) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <section className="relative w-full bg-canvas flex flex-col justify-end p-2 sm:p-4 min-h-svh">
      
      <div className="relative mx-auto flex min-h-[calc(100svh-1rem)] sm:min-h-[calc(100svh-2rem)] w-full max-w-[1920px] 3xl:max-w-[2400px] flex-col overflow-hidden rounded-[24px] sm:rounded-[28px] 3xl:rounded-[36px] bg-ink-950">
        
        <div className="absolute inset-0 z-0 select-none pointer-events-none">
          <picture className="absolute inset-0 w-full h-full">
            <source media="(max-width: 768px)" srcSet="/images/bg-mobile.webp" />
            <source srcSet="/images/prius-home-desktop.webp" />
            <img 
              src="/images/prius-home-desktop.webp" 
              alt="Experiencia Prius Playa Grande" 
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </picture>
          <div className="absolute inset-0 bg-white/[0.05] mix-blend-overlay" />
          <div className="absolute inset-0 hero-overlay" />
        </div>

        <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 max-w-[1140px] 3xl:max-w-[1600px] relative z-10 pt-28 sm:pt-36 3xl:pt-48 mb-auto">
          
          <div className="hidden lg:flex flex-wrap gap-3 3xl:gap-4 mb-6 3xl:mb-8">
            <span className="inline-flex select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/30 bg-white/10 px-4 py-2 3xl:px-6 3xl:py-2.5 text-[11px] sm:text-[0.8125rem] 3xl:text-sm font-medium text-white backdrop-blur-md">
              <Check size={14} className="text-gold-text" strokeWidth={3} />
              Mercado Playa · Cocinas a la vista
            </span>
            <span className="inline-flex select-none items-center whitespace-nowrap rounded-full border border-white/10 bg-white/10 px-4 py-2 3xl:px-6 3xl:py-2.5 text-[11px] sm:text-[0.8125rem] 3xl:text-sm font-medium text-white/90 backdrop-blur-md">
              Grab & Go a pasos de tu carpa
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            
            <div>
              <h1 className="h1-hero h1-hero-photo text-white select-none">
                TU DESCANSO <br />
                EN LA PLAYA. <br />
                <em>EN PRIUS.</em>
              </h1>
            </div>

            <div className="flex flex-col justify-end">
              <p className="max-w-[44ch] text-sm sm:text-base md:text-[1.1rem] 3xl:text-[1.35rem] leading-[1.55] font-normal text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)] text-balance xl:px-3">
                Tu lugar en Playa Grande para que disfrutes el verano.<br />Prius, donde el primero, sos vos!
              </p>
              
              {/* Botones de Acción de Alta Gama Redondeados (Píldora) */}
              <div className="mt-7 3xl:mt-10 flex flex-col sm:flex-row gap-3">
                
                {/* Botón Principal: Ver Balneario */}
                <button 
                  onClick={() => scrollToSection('servicios')}
                  className="group btn-primary gap-2.5 h-12 3xl:h-14 w-full sm:w-auto py-0 px-7 3xl:px-9 3xl:text-lg active:scale-[0.98]"
                >
                  <span>VER BALNEARIO</span>
                  <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>

                {/* Botón Secundario: Mercado Playa */}
                <button 
                  onClick={() => scrollToSection('mercado-playa')}
                  className="group btn-ghost gap-2.5 h-12 3xl:h-14 w-full sm:w-auto py-0 px-7 3xl:px-9 3xl:text-lg active:scale-[0.98]"
                >
                  <span>MERCADO PLAYA</span>
                  <ArrowUpRight size={15} className="text-gold-text transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>

              </div>
            </div>

          </div>
        </div>

        <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 max-w-[1140px] 3xl:max-w-[1600px] relative z-10 mt-auto pb-6 sm:pb-8 shrink-0">
          <div className="transition-all duration-500 opacity-100">
            <button
              onClick={() => scrollToSection('mercado-playa')}
              className="group mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-white/40 bg-ink-900/35 py-1 pl-1 pr-3 backdrop-blur-md transition-colors hover:border-white hover:bg-white/[0.12] sm:py-1.5 sm:pl-1.5 sm:pr-4 3xl:px-6 cursor-pointer"
            >
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[11px] 3xl:text-xs font-bold text-ink-950 sm:gap-1.5 sm:px-3 sm:py-1">
                <Sparkles size={12} className="shrink-0" strokeWidth={2.2} />
                Nuevo
              </span>
              
              <span className="block sm:hidden text-[11px] font-medium text-white/90 font-sans">
                Mercado Playa · Cocinas a la vista
              </span>

              <span className="hidden sm:block text-[0.8125rem] sm:text-[0.875rem] 3xl:text-base font-medium text-white/90 font-sans">
                <span className="font-semibold">MERCADO PLAYA</span> · Cocinas a la vista en la esquina de Playa Grande
              </span>

              <ArrowUpRight size={14} className="shrink-0 text-white/80 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

      </div>
    </section>
  )
}