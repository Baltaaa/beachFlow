import { useEffect, useRef, useState } from 'react'
import MarcoPlanoClaro from '../../../components/plano/MarcoPlanoClaro'
import SelectorFechas from '../marco/SelectorFechas'
import SelectorPersonas from '../marco/SelectorPersonas'
import { ContextoPieMarco } from '../marco/contextoMarco'
import '../marco/plano-claro.css'
import { unidadesNecesarias, useReservar } from './useFlowReservar'
import { usePlanoLugar } from './usePlanoLugar'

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

const chipDeTipo = (tipo) => (tipo === 'carpa' ? 'carpas' : tipo === 'sombrilla' ? 'sombrillas' : null)

/**
 * Paso 2 — Lugar. El plano de priusApp sin excepciones (MarcoPlanoClaro +
 * PlanoClaro + CeldaClara, como la pantalla completa "vista clientes" del
 * CRM), ocupando todo el alto debajo de la topbar y el stepper. Ya no es una
 * ventana: no hay onCerrar.
 */
export default function PasoLugar() {
  const { config, state, actions, irAConsulta, irA, amplia } = useReservar()
  // Los chips arrancan en el tipo elegido en Fechas.
  const [tipoFiltro, setTipoFiltro] = useState(() => chipDeTipo(state.tipo))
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
        {plano.pie(null)}
      </ContextoPieMarco.Provider>
    </div>
  )
}
