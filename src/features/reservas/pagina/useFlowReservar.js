import { createContext, useContext, useMemo, useReducer } from 'react'
import { leerFlow, limpiarFlow } from '../persistenciaFlow'

// Estado del flujo de /reservar (12/2026). El paso NO vive acá: es la ruta
// (/reservar, /lugar, /confirmar, /listo), así el "atrás" del navegador
// vuelve un paso solo. Las reglas son las del flujo de 6 pasos: cambian el
// recorrido y la piel, no el negocio.
export const ESTADO_INICIAL = {
  fechas: { desde: null, hasta: null, tipoAlquiler: null },
  personas: 1,
  // Carpa o sombrilla, elegida en Fechas. Con eso arrancan los chips del plano.
  tipo: null,
  unidades: { principal: null, sugerida: null },
  datos: { nombre: '', apellido: '', telefono: '', email: '', dni: '' },
  leadId: null,
  metodoPago: null,
  aceptaCondiciones: false,
  resultado: null,
  // idle | pausadas
  estado: 'idle',
  motivoConsulta: null,
  // Avisos que no se guardan: el de "Tus datos" (login fallido, sesión
  // vencida) y el de Lugar (lo elegido se ocupó).
  avisoSesion: null,
  avisoLugar: null,
  // Simulador de pago online (VITE_PAGO_ONLINE_MODO=simulado): solo en
  // memoria, nunca en prius_reserva_v2. { monto, concepto, referencia, medio,
  // cuotas, escenario, procesando, respuesta } o null.
  pago: null,
}

// Al montar se restaura lo guardado en la pestaña (vuelta de Google, refresh).
function inicial(avisoInicial) {
  const guardado = leerFlow()
  const { paso: _paso, ...resto } = guardado ?? {}
  return { ...ESTADO_INICIAL, ...resto, avisoSesion: avisoInicial ?? null }
}

function reducer(state, action) {
  switch (action.type) {
    // Fechas desde el Paso 1: otra búsqueda, la selección se suelta.
    case 'SET_FECHAS':
      return { ...state, fechas: { ...state.fechas, ...action.fechas }, unidades: ESTADO_INICIAL.unidades }
    // Fechas desde el header del plano: la selección se conserva y el plano
    // la suelta con aviso si ya no está libre en las fechas nuevas.
    case 'CAMBIAR_FECHAS':
      return { ...state, fechas: { ...state.fechas, ...action.fechas } }
    case 'SET_PERSONAS':
      return { ...state, personas: Math.max(1, action.personas) }
    case 'SET_TIPO':
      return {
        ...state,
        tipo: action.tipo,
        unidades: state.unidades.principal?.tipo === action.tipo ? state.unidades : ESTADO_INICIAL.unidades,
      }
    case 'SET_UNIDAD_PRINCIPAL':
      return { ...state, unidades: { principal: action.unidad, sugerida: null }, tipo: action.unidad?.tipo ?? state.tipo }
    case 'SET_UNIDADES':
      return { ...state, unidades: action.unidades, tipo: action.unidades.principal?.tipo ?? state.tipo }
    case 'SET_UNIDAD_SUGERIDA':
      return { ...state, unidades: { ...state.unidades, sugerida: action.unidad } }
    case 'QUITAR_UNIDADES':
      return { ...state, unidades: ESTADO_INICIAL.unidades }
    case 'SET_DATOS':
      return { ...state, datos: { ...state.datos, ...action.datos } }
    case 'SET_LEAD_ID':
      return { ...state, leadId: action.leadId }
    case 'SET_METODO_PAGO':
      return { ...state, metodoPago: action.metodo }
    case 'SET_ACEPTA_CONDICIONES':
      return { ...state, aceptaCondiciones: action.valor }
    case 'SET_RESULTADO':
      return { ...state, resultado: action.resultado }
    case 'SET_ESTADO':
      return { ...state, estado: action.estado, motivoConsulta: action.motivo ?? null }
    case 'SET_AVISO_SESION':
      return { ...state, avisoSesion: action.aviso ?? null }
    case 'SET_AVISO_LUGAR':
      return { ...state, avisoLugar: action.aviso ?? null }
    case 'INICIAR_PAGO':
      return { ...state, pago: { medio: null, cuotas: 1, escenario: null, procesando: false, respuesta: null, ...action.pago } }
    case 'SET_PAGO':
      return state.pago ? { ...state, pago: { ...state.pago, ...action.pago } } : state
    case 'RESET':
      return ESTADO_INICIAL
    default:
      return state
  }
}

export function useFlowReservar(avisoInicial = null) {
  const [state, dispatch] = useReducer(reducer, avisoInicial, inicial)
  const actions = useMemo(
    () => ({
      setFechas: (fechas) => dispatch({ type: 'SET_FECHAS', fechas }),
      cambiarFechas: (fechas) => dispatch({ type: 'CAMBIAR_FECHAS', fechas }),
      setPersonas: (personas) => dispatch({ type: 'SET_PERSONAS', personas }),
      setTipo: (tipo) => dispatch({ type: 'SET_TIPO', tipo }),
      setUnidadPrincipal: (unidad) => dispatch({ type: 'SET_UNIDAD_PRINCIPAL', unidad }),
      setUnidades: (unidades) => dispatch({ type: 'SET_UNIDADES', unidades }),
      setUnidadSugerida: (unidad) => dispatch({ type: 'SET_UNIDAD_SUGERIDA', unidad }),
      quitarUnidades: () => dispatch({ type: 'QUITAR_UNIDADES' }),
      setDatos: (datos) => dispatch({ type: 'SET_DATOS', datos }),
      setLeadId: (leadId) => dispatch({ type: 'SET_LEAD_ID', leadId }),
      setMetodoPago: (metodo) => dispatch({ type: 'SET_METODO_PAGO', metodo }),
      setAceptaCondiciones: (valor) => dispatch({ type: 'SET_ACEPTA_CONDICIONES', valor }),
      setResultado: (resultado) => {
        // Reserva creada: lo guardado ya no sirve y no se puede "continuar".
        limpiarFlow()
        dispatch({ type: 'SET_RESULTADO', resultado })
      },
      setEstado: (estado, motivo) => dispatch({ type: 'SET_ESTADO', estado, motivo }),
      setAvisoSesion: (aviso) => dispatch({ type: 'SET_AVISO_SESION', aviso }),
      setAvisoLugar: (aviso) => dispatch({ type: 'SET_AVISO_LUGAR', aviso }),
      iniciarPago: (pago) => dispatch({ type: 'INICIAR_PAGO', pago }),
      setPago: (pago) => dispatch({ type: 'SET_PAGO', pago }),
      reset: () => {
        limpiarFlow()
        dispatch({ type: 'RESET' })
      },
    }),
    [],
  )
  return { state, actions }
}

// Lo que comparten los pasos: { config, state, actions, cuentaCliente,
// obtenerToken, irAConsulta, irA, amplia }.
export const ContextoReservar = createContext(null)
export function useReservar() {
  return useContext(ContextoReservar)
}

export function unidadesNecesarias(personas, capacidad) {
  return Math.ceil(personas / (capacidad || 1))
}
