import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CalendarClock, MessageCircle } from 'lucide-react'
import { supabaseConfigurado } from '../lib/supabase'
import { useConfigReservas } from '../features/reservas/useConfigReservas'
import { useTurnstile, turnstileConfigurado } from '../features/reservas/useTurnstile'
import { useCuentaCliente } from '../features/cuenta/useCuentaCliente'
import { useEsAmplia } from '../features/reservas/marco/useEsAmplia'
import { guardarFlow, leerErrorOAuth, limpiarFlow, limpiarUrlRetorno } from '../features/reservas/persistenciaFlow'
import { hoyArgentinaISO, resumenFechas } from '../features/reservas/fechas'
import {
  MENSAJE_RESERVAS_PAUSADAS,
  PAGO_FRANJA,
  PAUSADAS_COTIZAR,
  PAUSADAS_TITULO,
  PASOS_RESERVAR,
  RESERVAR_EYEBROW,
  RESERVAR_TITULO,
  RESERVAR_TITULO_DESTACADO,
  mensajeDeErrorOAuth,
} from '../features/reservas/mensajes'
import ShellCuenta from '../features/cuenta/pagina/ShellCuenta'
import StepperReserva, { StepperCompacto } from '../features/reservas/pagina/StepperReserva'
import { ContextoReservar, useFlowReservar } from '../features/reservas/pagina/useFlowReservar'
import { pagoOnlineSimulado } from '../features/pagos/proveedorPagos'
import '../styles/reservar.css'

export const ASUNTO_CONSULTA_RESERVA = 'Reserva de carpas / sombrillas'
const WHATSAPP = 'https://wa.me/542235765482'

const TEXTO_MOTIVO = {
  temporada: 'Quiero consultar por una reserva de temporada completa.',
  grupo_grande: 'Somos un grupo grande, necesito coordinar la reserva directamente.',
  sin_disponibilidad: 'No encontré disponibilidad online para estas fechas/unidades.',
  contacto: 'Quiero hacer una consulta sobre mi reserva.',
}

function armarMensajeContexto(motivo, { fechas, personas }) {
  const partes = []
  if (fechas.desde) partes.push(`Fechas: ${resumenFechas(fechas.desde, fechas.hasta)}`)
  if (personas) partes.push(`Personas: ${personas}`)
  const base = TEXTO_MOTIVO[motivo] ?? TEXTO_MOTIVO.contacto
  return partes.length ? `${base} (${partes.join(' · ')})` : base
}

const RUTA = Object.fromEntries(PASOS_RESERVAR.map((p) => [p.id, p.ruta]))
RUTA.listo = '/reservar/listo'
RUTA.pago = '/reservar/pago'

function pasoDeRuta(pathname) {
  const limpio = pathname.replace(/\/+$/, '')
  if (limpio === '/reservar/lugar') return 'lugar'
  if (limpio === '/reservar/confirmar') return 'confirmar'
  if (limpio === '/reservar/listo') return 'listo'
  if (limpio.startsWith('/reservar/pago')) return 'pago'
  return 'fechas'
}

/**
 * /reservar (12/2026): la reserva online en 3 pasos con el shell de Mi
 * cuenta. Cada paso es una ruta (el "atrás" del navegador vuelve un paso):
 * /reservar (Fechas) → /reservar/lugar → /reservar/confirmar → /reservar/listo.
 * Ninguna regla de negocio cambia respecto del overlay de 6 pasos.
 *
 * Guardas: sin fechas válidas (o sin tipo) cualquier paso vuelve a
 * /reservar; sin unidad elegida, Confirmar vuelve a Lugar; Listo sin una
 * reserva recién creada va a /mi-prius/reservas.
 */
export default function Reservar() {
  const { pathname, state: estadoRuta } = useLocation()
  const paso = pasoDeRuta(pathname)
  const navigate = useNavigate()
  const { config, cargando: cargandoConfig } = useConfigReservas()
  // Vuelta de Google con error (?error=…#error=…): el aviso va en "Tus datos".
  // Desde /?reserva=continuar (flow viejo) llega ya armado en el state.
  const [avisoLogin] = useState(() => {
    if (estadoRuta?.avisoLogin) return estadoRuta.avisoLogin
    const error = leerErrorOAuth()
    return error ? mensajeDeErrorOAuth(error) : null
  })
  const { state, actions } = useFlowReservar(avisoLogin)
  const { widget, obtenerToken } = useTurnstile()
  const cuentaCliente = useCuentaCliente()
  const amplia = useEsAmplia()

  // ?reserva=continuar y los restos de un error de OAuth: fuera de la URL, así
  // un refresh no repite el aviso.
  useEffect(() => {
    limpiarUrlRetorno()
  }, [])

  // Todo el flow en sessionStorage en cada cambio (vuelta de Google y
  // refresh). Nunca una reserva ya creada.
  useEffect(() => {
    if (!state.resultado && paso !== 'listo') guardarFlow(state, paso)
  }, [state, paso])

  // Volver (con "atrás") desde Listo a un paso: la reserva ya está hecha, se
  // arranca de cero. Solo después de haber mostrado Listo: al confirmar, el
  // resultado llega un render antes que la ruta nueva.
  const listoMostradoRef = useRef(false)
  useEffect(() => {
    if (paso === 'listo') listoMostradoRef.current = true
    else if (state.resultado && listoMostradoRef.current) {
      listoMostradoRef.current = false
      actions.reset()
    }
  }, [paso, state.resultado, actions])

  // Cada paso arranca arriba de todo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [paso])

  const irA = useCallback((destino, opciones) => navigate(RUTA[destino], opciones), [navigate])

  // Salida a la consulta de siempre (temporada, grupo grande, sin
  // disponibilidad, pausadas, límites): el Paso 2 de datos del cotizador de la
  // landing, con el mismo envío a n8n. El contexto va en `mensaje`.
  const irAConsulta = useCallback(
    (motivo, extra = {}) => {
      limpiarFlow()
      navigate('/#contacto', {
        state: {
          consultaReserva: {
            asunto: ASUNTO_CONSULTA_RESERVA,
            mensaje: armarMensajeContexto(motivo, { ...state, ...extra }),
          },
        },
      })
    },
    [navigate, state],
  )

  const valor = useMemo(
    () => ({ config, state, actions, cuentaCliente, obtenerToken, irAConsulta, irA, amplia }),
    [config, state, actions, cuentaCliente, obtenerToken, irAConsulta, irA, amplia],
  )

  // Sin Supabase o sin Turnstile configurados, ningún paso puede funcionar.
  const pausado =
    !supabaseConfigurado ||
    !turnstileConfigurado ||
    (!cargandoConfig && (!config || config.activo === false)) ||
    state.estado === 'pausadas'

  // Guardas.
  const { desde, hasta, tipoAlquiler } = state.fechas
  const fechasOk = !!desde && !!hasta && !!tipoAlquiler && desde >= hoyArgentinaISO()
  if (paso === 'listo' && !state.resultado) return <Navigate to="/mi-prius/reservas" replace />
  if (!pausado && paso !== 'listo' && !state.resultado) {
    if ((paso === 'lugar' || paso === 'confirmar' || paso === 'pago') && (!fechasOk || !state.tipo)) return <Navigate to="/reservar" replace />
    if (paso === 'confirmar' && !state.unidades.principal) return <Navigate to="/reservar/lugar" replace />
    // El checkout simulado vive en memoria: recargado (o con el modo apagado)
    // vuelve a Confirmar.
    if (paso === 'pago' && (!pagoOnlineSimulado || !state.pago)) return <Navigate to="/reservar/confirmar" replace />
  }

  const enLugar = paso === 'lugar' && !pausado && !cargandoConfig
  const conStepper = !pausado && (paso === 'fechas' || paso === 'lugar' || paso === 'confirmar')

  let contenido
  if (pausado) {
    contenido = <Pausadas onConsulta={() => irAConsulta('contacto')} />
  } else if (cargandoConfig) {
    contenido = <div className="skeleton rv-sk-paso" aria-busy="true" aria-label="Cargando" />
  } else {
    contenido = <Outlet />
  }

  return (
    <ContextoReservar.Provider value={valor}>
      {/* Toda la página entra en la pantalla (100dvh) y nunca scrollea: cada
          paso se arma con el alto que queda (ver reservar.css). En Fechas, la
          foto del hero es el fondo de la página. */}
      <ShellCuenta sinReservar pantalla ancho={enLugar} fondo={paso === 'fechas' && !pausado}>
        <div className="rv-turnstile" aria-hidden="true">
          {widget}
        </div>
        {paso === 'fechas' && !pausado && (
          <header className="rv-titulo-fechas">
            <div className="eyebrow">
              <span /> {RESERVAR_EYEBROW}
            </div>
            <h1>
              {RESERVAR_TITULO} <em>{RESERVAR_TITULO_DESTACADO}</em>
            </h1>
          </header>
        )}
        {!pausado && paso === 'pago' && (
          <div className="rv-franja-simulacion" role="note" data-franja-simulacion>
            {PAGO_FRANJA}
          </div>
        )}
        {/* Los dos steppers; el CSS muestra el compacto en mobile y en
            pantallas bajas, y el de tabs en el resto. */}
        {conStepper && (
          <>
            <StepperReserva paso={paso} />
            <StepperCompacto paso={paso} />
          </>
        )}
        <div className="rv-paso-area">{contenido}</div>
      </ShellCuenta>
    </ContextoReservar.Provider>
  )
}

/**
 * Reservas online apagadas (config_reservas_publicas.activo = false, sin
 * Supabase/Turnstile, o la RPC respondió reservas_desactivadas):
 * "Reservas online · Próximamente", con el cotizador (#contacto, el mismo envío
 * a n8n de siempre) y WhatsApp. Nunca un callejón sin salida.
 */
function Pausadas({ onConsulta }) {
  return (
    <div className="public-wrap">
      <div className="empty-state rv-proximamente" data-reservas-pausadas data-reservas-proximamente>
        <div className="empty-icon">
          <CalendarClock size={22} strokeWidth={1.8} />
        </div>
        <span className="section-kicker">Muy pronto</span>
        <h2>{PAUSADAS_TITULO}</h2>
        <p>{MENSAJE_RESERVAS_PAUSADAS}</p>
        <div className="rv-pausadas-acciones">
          <button type="button" className="yellow-button" onClick={onConsulta}>
            {PAUSADAS_COTIZAR}
          </button>
          <a className="outline-button on-light" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={14} /> WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}
