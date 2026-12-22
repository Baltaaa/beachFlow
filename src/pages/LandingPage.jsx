import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { hayQueContinuar, leerErrorOAuth } from '../features/reservas/persistenciaFlow'
import { mensajeDeErrorOAuth } from '../features/reservas/mensajes'
import { useCuentaCliente } from '../features/cuenta/useCuentaCliente'
import Navbar from '../components/landing/Navbar'
import Hero from '../components/landing/Hero'
import Partners from '../components/landing/Partners'
import Services from '../components/landing/Services'
import MercadoPlaya from '../components/landing/MercadoPlaya'
import Testimonials from '../components/landing/Testimonials'
import ContactSection from '../components/ContactSection'
import Footer from '../components/landing/Footer'

export default function LandingPage() {
  // Compatibilidad (12/2026): un cliente que salió a Google desde el overlay
  // viejo vuelve a /?reserva=continuar con su flow guardado (v1, se migra a
  // v2 al leerlo). Se lo manda a /reservar/confirmar, después de que
  // supabase-js termine de leer la sesión de la URL (PKCE ?code=…). El error
  // de OAuth, si vino, viaja en el state porque la URL se limpia antes.
  const [continuar] = useState(hayQueContinuar)
  const [avisoLogin] = useState(() => {
    const error = continuar ? leerErrorOAuth() : null
    return error ? mensajeDeErrorOAuth(error) : null
  })
  const { cargando: cargandoSesion } = useCuentaCliente()

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.15, // Gatilla cuando el 15% del elemento es visible
    }

    const handleIntersect = (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed')
          observer.unobserve(entry.target) // Una vez animado, deja de observarlo
        }
      })
    }

    const observer = new IntersectionObserver(handleIntersect, observerOptions)
    
    // Captura todas las secciones con la clase reveal
    const revealElements = document.querySelectorAll('.reveal')
    revealElements.forEach((el) => observer.observe(el))

    return () => {
      revealElements.forEach((el) => observer.unobserve(el))
    }
  }, [])

  // Llegada desde otra página con ancla (ej. "Reservar" de /mi-prius →
  // /#contacto): la sección recién existe después del primer render.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 100)
    return () => clearTimeout(t)
  }, [])

  if (continuar && !cargandoSesion) {
    return <Navigate to="/reservar/confirmar" replace state={{ avisoLogin }} />
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-strong selection:bg-gold selection:text-ink-950">
      <Navbar />
      <main className="relative z-20 overflow-x-clip">
        {/* El Hero ya inicia animado directamente para dar feedback inmediato */}
        <div data-theme="dark">
          <Hero />
        </div>
        
        <div id="partners" className="reveal" data-theme="light">
          <Partners />
        </div>
        <div id="servicios" className="reveal" data-theme="light">
          <Services />
        </div>
        {/* Mercado Playa (antes "Eventos con sello Prius"): fondo celeste → header claro. */}
        <div id="mercado-playa" className="reveal" data-theme="light">
          <MercadoPlaya />
        </div>
        <div id="testimonios" className="reveal" data-theme="light">
          <Testimonials />
        </div>
        <div id="contacto" className="reveal relative z-30" data-theme="light">
          <ContactSection />
        </div>
      </main>
      <div data-theme="dark">
        <Footer />
      </div>
    </div>
  )
}