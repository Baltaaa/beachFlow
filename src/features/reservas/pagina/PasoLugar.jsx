import { useEffect, useRef, useState } from 'react'
import MarcoPlanoClaro from '../../../components/plano/MarcoPlanoClaro'
import { unidadEmoji } from '../../../lib/unidadIcono'
import SelectorFechas from '../marco/SelectorFechas'
import SelectorPersonas from '../marco/SelectorPersonas'
import { ContextoPieMarco } from '../marco/contextoMarco'
import '../marco/plano-claro.css'
import { elegirPorMi } from '../elegirPorMi'
import { LUGAR_ELEGI_POR_MI, MENSAJE_ELEGI_SIN_LUGAR, MENSAJE_SIN_VECINA } from '../mensajes'
import { unidadesNecesarias, useReservar } from './useFlowReservar'
import { ESCALA_COMODA, usePlanoLugar } from './usePlanoLugar'

const AVISO_MS = 5000
const ID_FUENTE = 'fuente-manrope-marco'
const URL_FUENTE = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap'

// Manrope solo para el marco (copia de priusApp): se pide la primera vez que
// se entra al plano, como hacía el overlay.
function cargarManrope() {
  if (document.getElementById(ID_FUENTE)) return
  const link = document.createElement('link')
  link.id = ID_FUENTE
  link.rel = 'stylesheet'
  link.href = URL_FUENTE
  document.head.appendChild(link)
}

/**
 * Paso 2 — Lugar. El plano de priusApp sin excepciones (MarcoPlanoClaro +
 * PlanoClaro + CeldaClara, como la pantalla completa "vista clientes" del
 * CRM), ocupando todo el alto debajo de la topbar y el stepper. Ya no es una
 * ventana: no hay onCerrar.
 */
export default function PasoLugar() {
  const { config, state, actions, irAConsulta, irA, amplia } = useReservar()
  // Los chips arrancan en "Todo": con el tipo del Paso 1 prendido, el aro de
  // `resaltada` caía sobre todas las celdas de ese tipo y la vecina sugerida
  // no se distinguía de una libre. "Elegí por mí" sigue usando ese tipo.
  const [tipoFiltro, setTipoFiltro] = useState(null)
  const [rotado, setRotado] = useState(false)
  const [avisoMarco, setAvisoMarco] = useState(null)
  const [nodoPie, setNodoPie] = useState(null)
  const mapaRef = useRef(null)

  useEffect(cargarManrope, [])
  useEffect(() => {
    if (!avisoMarco) return
    const t = setTimeout(() => setAvisoMarco(null), AVISO_MS)
    return () => clearTimeout(t)
  }, [avisoMarco])

  const plano = usePlanoLugar({
    config,
    state,
    actions,
    irAConsulta,
    tipoFiltro,
    amplia,
    mapaRef,
    rotado,
    onContinuar: () => irA('confirmar'),
  })

  // Personas desde el header, con las mismas reglas del plano: grupo grande
  // sale a consulta; si cambia cuántas unidades hacen falta, el plano busca o
  // suelta la vecina.
  function cambiarPersonas(personas) {
    const { principal } = state.unidades
    if (principal && unidadesNecesarias(personas, principal.capacidad) > config.max_unidades_por_reserva) {
      actions.setPersonas(personas)
      irAConsulta('grupo_grande', { personas })
      return
    }
    actions.setPersonas(personas)
  }

  // Acerca el mapa a la casilla elegida si se ve más chica que la escala
  // cómoda (la misma del primer toque).
  function acercarA(unidad) {
    requestAnimationFrame(() => {
      const mapa = mapaRef.current
      const nodo = document.querySelector(`[data-paso-lugar] [data-cuerpo-marco] [data-celda="${unidad.tipo}-${unidad.numero}"]`)
      if (!mapa || !nodo) return
      const { escala, escalaMax } = mapa.estado()
      const comoda = ESCALA_COMODA[amplia ? 'amplia' : 'compacta']
      if (escala >= comoda - 0.01) return
      const caja = nodo.getBoundingClientRect()
      mapa.acercarEn(caja.left + caja.width / 2, caja.top + caja.height / 2, Math.min(escalaMax, comoda) / escala)
    })
  }

  // "Elegí por mí" (decisión de Balta: el orden del plano): la primera libre
  // del tipo elegido en Fechas, en el orden de disponibilidad_publica y, si hacen falta dos, la
  // vecina. Queda marcada (elegida y sugerida) y se puede cambiar tocando otra.
  function elegirPorMiAhora() {
    if (!plano.datosAlDia) return
    const tipo = state.tipo ?? (tipoFiltro === 'sombrillas' ? 'sombrilla' : 'carpa')
    const r = elegirPorMi({ unidades: plano.unidades, tipo, personas: state.personas, maxUnidades: config.max_unidades_por_reserva })
    if (r.error === 'sin_lugar') {
      plano.setAviso(MENSAJE_ELEGI_SIN_LUGAR)
      return
    }
    if (r.error === 'grupo_grande') {
      irAConsulta('grupo_grande')
      return
    }
    plano.setAviso(null)
    if (r.error === 'sin_vecina') {
      actions.setUnidadPrincipal(r.principal)
      plano.setAviso(MENSAJE_SIN_VECINA)
    } else {
      actions.setUnidades({ principal: r.principal, sugerida: r.sugerida })
    }
    acercarA(r.principal)
  }

  const botonElegiPorMi = (
    <button type="button" className="rv-elegi-por-mi" onClick={elegirPorMiAhora} disabled={!plano.datosAlDia} data-elegi-por-mi>
      {LUGAR_ELEGI_POR_MI}
    </button>
  )

  const toastMarco = avisoMarco && (
    <div
      role="status"
      className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[90%] bg-black text-white text-[13px] leading-[18px] font-medium rounded-full px-4 py-2 shadow-lg"
    >
      {avisoMarco}
    </div>
  )

  return (
    <div className="rv-lugar rv-marco" data-paso-lugar>
      <ContextoPieMarco.Provider value={nodoPie}>
        <MarcoPlanoClaro
          variante={amplia ? 'amplia' : 'compacta'}
          // El logo ya está en la topbar.
          logo={null}
          selectorFecha={
            <SelectorFechas
              fechas={state.fechas}
              config={config}
              amplia={amplia}
              onCambiar={actions.cambiarFechas}
              onError={setAvisoMarco}
            />
          }
          selectorPersonas={<SelectorPersonas personas={state.personas} amplia={amplia} onCambiar={cambiarPersonas} />}
          // Chips "🏠 Carpas" y "🏖️ Sombrillas", como en el CRM.
          emojiCarpa={unidadEmoji('carpa')}
          emojiSombrilla={unidadEmoji('sombrilla')}
          tipo={tipoFiltro}
          onTipo={setTipoFiltro}
          onRefrescar={plano.refrescar}
          refrescando={plano.refrescando}
          cuerpo="mapa"
          claseCuerpo="border border-[#EDEDED]"
          leyenda={plano.leyenda}
          aviso={
            <>
              {plano.aviso}
              {toastMarco}
            </>
          }
          pieRef={setNodoPie}
          rotado={rotado}
          onRotar={() => setRotado((v) => !v)}
          cargando={plano.cargando}
          mapaRef={mapaRef}
          resetKey={tipoFiltro ?? ''}
        >
          {plano.plano}
        </MarcoPlanoClaro>
        {plano.pie(botonElegiPorMi)}
      </ContextoPieMarco.Provider>
    </div>
  )
}
