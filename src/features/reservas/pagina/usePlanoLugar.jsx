import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDisponibilidad } from '../useDisponibilidad'
import { cotizar } from '../api'
import { buscarVecina } from '../vecina'
import { unidadConEmoji } from '../../../lib/unidadIcono'
import { formatoPesos, resumenFechas } from '../fechas'
import PlanoClaro from '../../../components/plano/PlanoClaro'
import CeldaClara from '../../../components/plano/CeldaClara'
import {
  CONSULTAR,
  LUGAR_CONTINUAR,
  LUGAR_ELEGI,
  LUGAR_PRECIO_CORTO,
  LUGAR_PRECIO_ESTIMADO,
  MENSAJE_SIN_LUGAR,
  MENSAJE_SIN_VECINA,
  MENSAJE_TOCAR_DE_NUEVO,
  MENSAJE_UNIDAD_OCUPADA_EN_FECHAS,
  MENSAJE_UNIDAD_TOMADA,
  TIPO_NOMBRE,
} from '../mensajes'
import PiePaso from '../marco/PiePaso'
import LeyendaPlano from '../marco/LeyendaPlano'
import { unidadesNecesarias } from './useFlowReservar'

const ESTADO_LABEL = { libre: 'libre', ocupada: 'ocupada', elegida: 'tu elección', sugerida: 'sugerida' }
const AYUDA_MS = 1800
const MENSAJE_ERROR_PLANO = 'No pudimos actualizar el plano. Probá de nuevo con ↻.'

// "El primer toque acerca" (vive acá, nunca en src/components/plano): si la
// casilla tocada se ve más chica que el mínimo táctil, el toque acerca en ese
// punto en vez de elegir. Escala a partir de la cual la casilla ya es cómoda:
// `tactil` (mobile) mide 44×36 a escala 1; `compacta` (desde md) mide 28×20,
// y llega a 44×36 recién a 1.8.
export const ESCALA_COMODA = { amplia: 1.8, compacta: 1 }
const FACTOR_MINIMO = 1.8

const coincideTipo = (slot, tipo) => !tipo || (tipo === 'carpas' ? slot.tipo === 'carpa' : slot.tipo === 'sombrilla')

// En compacta (mobile) siempre es táctil. En amplia solo con puntero grueso
// (tablet): con mouse, el click elige directo.
function esToqueGrueso(amplia) {
  if (!amplia) return true
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
}

// Precio estimado en efectivo de lo elegido (cotizar × unidades).
function usePrecioEstimado(tipo, cantidad, fechas) {
  const { desde, hasta, tipoAlquiler } = fechas
  const clave = tipo && desde && hasta ? `${tipo}|${tipoAlquiler}|${desde}|${hasta}` : null
  const [precio, setPrecio] = useState({ clave: null, valor: null })
  useEffect(() => {
    if (!clave) return
    let vivo = true
    cotizar(tipo, tipoAlquiler, 'efectivo', desde, hasta)
      .then((valor) => vivo && setPrecio({ clave, valor }))
      .catch(() => vivo && setPrecio({ clave, valor: null }))
    return () => {
      vivo = false
    }
  }, [clave, tipo, tipoAlquiler, desde, hasta])
  return precio.clave === clave && precio.valor != null ? precio.valor * cantidad : null
}

/**
 * Paso 2 de /reservar — el plano "vista clientes" en vivo dentro de
 * MarcoPlanoClaro. Es un hook porque el mapa tiene que ser el `children`
 * directo del marco: acá vive la lógica y se devuelven las piezas.
 *
 * Reglas (las mismas del flujo anterior): vecina sugerida para grupos
 * (calculada en el cliente, vecina.js), capacidad, grupo grande a consulta,
 * deselección con aviso si lo elegido pasa a ocupado (en vivo o al cambiar
 * las fechas del header) y el primer toque acerca.
 *
 * Devuelve { plano, leyenda, aviso, pie, cargando, refrescando, refrescar }.
 */
export function usePlanoLugar({ config, state, actions, irAConsulta, tipoFiltro, amplia, mapaRef, rotado, onContinuar }) {
  const { desde, hasta } = state.fechas
  const rangoActual = desde && hasta ? `${desde}|${hasta}` : null
  const { unidades, rango, cargando, refrescando, error, refrescar } = useDisponibilidad(desde, hasta)
  // Datos del rango del header (no de las fechas anteriores mientras llegan
  // las nuevas).
  const datosAlDia = rango === rangoActual
  // Aviso con el que se llega (Confirmar → "lo elegido se ocupó").
  const [aviso, setAviso] = useState(() => state.avisoLugar)
  const [ayuda, setAyuda] = useState(false)
  const ayudaRef = useRef(null)
  // Rango de la última disponibilidad revisada: si cambió, la unidad no se
  // "tomó" recién, es que no está libre en las fechas nuevas del header.
  const rangoRevisadoRef = useRef(null)

  useEffect(() => {
    if (state.avisoLugar) actions.setAvisoLugar(null)
    return () => clearTimeout(ayudaRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { principal, sugerida } = state.unidades

  // En vivo y al cambiar de fechas: si lo elegido pasó a ocupado, se
  // deselecciona con aviso.
  useEffect(() => {
    if (!datosAlDia) return
    const cambioDeFechas = rangoRevisadoRef.current !== null && rangoRevisadoRef.current !== rango
    rangoRevisadoRef.current = rango
    if (!principal) return
    const texto = cambioDeFechas ? MENSAJE_UNIDAD_OCUPADA_EN_FECHAS : MENSAJE_UNIDAD_TOMADA
    const actualizada = unidades.find((u) => u.unidad_id === principal.unidad_id)
    const sugeridaActualizada = sugerida && unidades.find((u) => u.unidad_id === sugerida.unidad_id)
    if (actualizada?.bloqueada || (sugerida && !sugeridaActualizada)) {
      actions.quitarUnidades()
      setAviso(texto)
    } else if (sugerida && sugeridaActualizada?.bloqueada) {
      actions.setUnidadSugerida(null)
      setAviso(texto)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unidades, rango])

  // Vecina para un grupo que necesita dos unidades: la misma regla que
  // buscar_unidad_vecina, sobre lo que ya devolvió disponibilidad_publica.
  const completarConVecina = useCallback(
    (slot) => {
      const vecina = buscarVecina(slot, unidades)
      if (vecina) actions.setUnidadSugerida(vecina.unidad)
      else setAviso(MENSAJE_SIN_VECINA)
    },
    [unidades, actions],
  )

  // Personas cambiadas desde el header con la selección hecha: si ahora
  // alcanza una unidad se suelta la vecina; si hacen falta dos, se busca. El
  // grupo grande lo saca a consulta PasoLugar.
  useEffect(() => {
    if (!principal || !datosAlDia) return
    const necesarias = unidadesNecesarias(state.personas, principal.capacidad)
    if (necesarias <= 1 && sugerida) actions.setUnidadSugerida(null)
    else if (necesarias === 2 && !sugerida) completarConVecina(principal)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.personas, datosAlDia])

  const elegir = useCallback(
    (slot) => {
      if (!slot?.unidad_id || slot.bloqueada) return
      setAviso(null)

      if (principal?.unidad_id === slot.unidad_id) {
        actions.quitarUnidades()
        return
      }
      if (sugerida?.unidad_id === slot.unidad_id) {
        actions.setUnidadSugerida(null)
        return
      }
      if (principal && slot.tipo === principal.tipo) {
        actions.setUnidadSugerida(slot)
        return
      }

      // Nueva selección principal (primera vez, o cambio de tipo: reinicia).
      actions.setUnidadPrincipal(slot)
      const necesarias = unidadesNecesarias(state.personas, slot.capacidad)
      if (necesarias > config.max_unidades_por_reserva) {
        irAConsulta('grupo_grande')
        return
      }
      if (necesarias === 2) completarConVecina(slot)
    },
    [principal, sugerida, state.personas, config, actions, irAConsulta, completarConVecina],
  )

  const tocar = useCallback(
    (slot, evento) => {
      // Mientras llegan los datos de las fechas nuevas, lo que se ve es viejo.
      if (!datosAlDia) return
      const mapa = mapaRef.current
      if (mapa && evento && esToqueGrueso(amplia)) {
        const { escala, escalaMax } = mapa.estado()
        const comoda = ESCALA_COMODA[amplia ? 'amplia' : 'compacta']
        if (escala < comoda - 0.01) {
          const destino = Math.min(escalaMax, Math.max(comoda, escala * FACTOR_MINIMO))
          mapa.acercarEn(evento.clientX, evento.clientY, destino / escala)
          setAyuda(true)
          clearTimeout(ayudaRef.current)
          ayudaRef.current = setTimeout(() => setAyuda(false), AYUDA_MS)
          return
        }
      }
      setAyuda(false)
      elegir(slot)
    },
    [datosAlDia, mapaRef, amplia, elegir],
  )

  const renderCelda = (slot) => {
    const estado =
      !slot.unidad_id || slot.bloqueada
        ? 'ocupada'
        : slot.unidad_id === principal?.unidad_id
          ? 'elegida'
          : slot.unidad_id === sugerida?.unidad_id
            ? 'sugerida'
            : 'libre'
    const coincide = coincideTipo(slot, tipoFiltro)
    return (
      <CeldaClara
        key={`${slot.tipo}-${slot.numero}`}
        numero={slot.numero}
        numberSide={slot.numberSide}
        tamano={amplia ? 'compacta' : 'tactil'}
        estado={estado}
        deshabilitada={!!tipoFiltro && !coincide}
        resaltada={!!tipoFiltro && coincide}
        onClick={(_, evento) => tocar(slot, evento)}
        etiqueta={`${TIPO_NOMBRE[slot.tipo] || slot.tipo} ${slot.numero}, ${ESTADO_LABEL[estado]}`}
        data-celda={`${slot.tipo}-${slot.numero}`}
        data-estado={estado}
      />
    )
  }

  const elegidas = [principal, sugerida].filter(Boolean)
  const necesarias = principal ? unidadesNecesarias(state.personas, principal.capacidad) : 0
  const seleccionCompleta = !!principal && (necesarias <= 1 || !!sugerida)
  const precio = usePrecioEstimado(seleccionCompleta ? principal.tipo : null, elegidas.length, state.fechas)
  // Resumen del pie: las unidades y, en desktop, fechas y personas (en mobile
  // ya están en las pills del header y no se repiten).
  const resumenSeleccion = useMemo(() => {
    if (!principal) return null
    const fechas = resumenFechas(desde, hasta).split(' · ')[0]
    const personas = `${state.personas} persona${state.personas === 1 ? '' : 's'}`
    return { unidades: elegidas.map((u) => unidadConEmoji(u.tipo, u.numero)).join(' + '), extra: [fechas, personas].join(' · ') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [principal, sugerida, desde, hasta, state.personas])

  const todoBloqueado = datosAlDia && unidades.length > 0 && unidades.every((u) => u.bloqueada)
  const textoAviso = aviso || (todoBloqueado ? MENSAJE_SIN_LUGAR : error ? MENSAJE_ERROR_PLANO : null)

  return {
    unidades,
    datosAlDia,
    setAviso,
    plano: <PlanoClaro unidades={unidades} renderCelda={renderCelda} rotado={rotado} />,
    leyenda: <LeyendaPlano amplia={amplia} />,
    aviso: ayuda ? (
      <div
        role="status"
        className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-black text-white text-[13px] leading-[18px] font-semibold rounded-full px-4 py-2 shadow-lg"
      >
        {MENSAJE_TOCAR_DE_NUEVO}
      </div>
    ) : (
      textoAviso && (
        <div
          role="status"
          data-aviso-plano
          className="absolute top-11 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100%-24px)] bg-white border border-[#E5E5E5] rounded-2xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.3)] pl-4 pr-2 py-2 flex items-center gap-3"
        >
          <span className="text-[13px] leading-[18px] font-medium text-black">{textoAviso}</span>
          {aviso || todoBloqueado ? (
            <button
              type="button"
              onClick={() => irAConsulta('sin_disponibilidad')}
              className="shrink-0 h-9 px-3 rounded-full text-[13px] font-semibold text-black hover:bg-[#F2F1EC] transition-colors"
            >
              {CONSULTAR}
            </button>
          ) : null}
        </div>
      )
    ),
    pie: (extraDerecha) => (
      <PiePaso
        izquierda={
          <div className="rv-pie-resumen" data-resumen-seleccion>
            <strong>
              {resumenSeleccion ? (
                <>
                  <span className="rv-pie-unidades">{resumenSeleccion.unidades}</span>
                  <span className="rv-pie-extra"> · {resumenSeleccion.extra}</span>
                </>
              ) : (
                LUGAR_ELEGI
              )}
            </strong>
            {precio != null && (
              <span className="rv-pie-precio" data-precio-estimado>
                <span className="rv-pie-precio-largo">{LUGAR_PRECIO_ESTIMADO(formatoPesos(precio))}</span>
                <span className="rv-pie-precio-corto">{LUGAR_PRECIO_CORTO(formatoPesos(precio))}</span>
              </span>
            )}
          </div>
        }
        derecha={
          <div className="rv-pie-acciones">
            {extraDerecha}
            <button type="button" className="yellow-button" onClick={onContinuar} disabled={!seleccionCompleta} data-continuar-lugar>
              {LUGAR_CONTINUAR}
            </button>
          </div>
        }
      />
    ),
    cargando,
    refrescando,
    refrescar,
  }
}
