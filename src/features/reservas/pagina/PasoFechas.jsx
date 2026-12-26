import { useEffect, useMemo, useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import { UNIDAD_EMOJI } from '../../../lib/unidadIcono'
import 'react-day-picker/style.css'
import '../rdp-reservas.css'
import { cotizar, obtenerDisponibilidad } from '../api'
import { dateAIso, formatoPesos, isoADate, resumenFechas, sumarDiasISO } from '../fechas'
import { errorTipoAlquiler, useRestriccionesFechas } from '../reglasFechas'
import {
  FECHAS_AYUDA,
  FECHAS_CTA,
  FECHAS_ERROR_CONSULTA,
  FECHAS_FALTA_HASTA,
  FECHAS_MODO,
  FECHAS_TITULO,
  LINK_CONSULTA_TEMPORADA,
  MENSAJE_SIN_TARIFA,
  PERSONAS_TITULO,
  TIPO_CONSULTANDO,
  TIPO_CONSULTAR,
  TIPO_ELEGI_FECHAS,
  TIPO_GRUPO_GRANDE,
  TIPO_HASTA,
  TIPO_NOMBRE,
  TIPO_POR_UNIDADES,
  TIPO_PRECIO_EFECTIVO,
  TIPO_SIN_TARIFA,
  TIPO_TITULO,
  TIPO_UNIDAD,
} from '../mensajes'
import { unidadesNecesarias, useReservar } from './useFlowReservar'

const TIPOS = [
  // El emoji es el del CRM (src/lib/unidadIcono.js): nunca Tent / Umbrella.
  { id: 'carpa', color: 'yellow' },
  { id: 'sombrilla', color: 'blue' },
]
const MODOS = ['dia', 'periodo']

// Capacidad de cada tipo: la de unidades.capacidad (vía
// disponibilidad_publica, lo único que la anon key puede leer), nunca fija en
// el código. Se pide para las fechas elegidas, o para hoy mientras no hay.
function useCapacidades(desde, hasta, hoyISO) {
  const d = desde ?? hoyISO
  const h = hasta ?? desde ?? hoyISO
  const [cap, setCap] = useState({ clave: null, valor: null })
  const clave = `${d}|${h}`
  useEffect(() => {
    let vivo = true
    obtenerDisponibilidad(d, h)
      .then((unidades) => {
        if (!vivo) return
        const valor = {}
        for (const u of unidades) valor[u.tipo] = Math.max(valor[u.tipo] ?? 0, u.capacidad ?? 0)
        setCap({ clave, valor })
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [d, h, clave])
  return cap.valor
}

// Precio en efectivo de cada tipo para las fechas (cotizar). null = sin tarifa.
function usePrecios(fechas) {
  const { desde, hasta, tipoAlquiler } = fechas
  const clave = desde && hasta && tipoAlquiler ? `${desde}|${hasta}|${tipoAlquiler}` : null
  const [precios, setPrecios] = useState({ clave: null, valor: null, error: false })
  useEffect(() => {
    if (!clave) return
    let vivo = true
    Promise.all(TIPOS.map((t) => cotizar(t.id, tipoAlquiler, 'efectivo', desde, hasta)))
      .then(([carpa, sombrilla]) => vivo && setPrecios({ clave, valor: { carpa, sombrilla }, error: false }))
      .catch(() => vivo && setPrecios({ clave, valor: null, error: true }))
    return () => {
      vivo = false
    }
  }, [clave, desde, hasta, tipoAlquiler])
  if (!clave || precios.clave !== clave) return { cargando: !!clave, valor: null, error: false }
  return { cargando: false, valor: precios.valor, error: precios.error }
}

/**
 * Paso 1 — Fechas: día o período, personas y carpa o sombrilla, con el precio
 * a la vista. Mismas validaciones que el flujo anterior (reglasFechas.js):
 * corte de no-show, anticipación máxima, tipo habilitado y tarifa.
 */
export default function PasoFechas() {
  const { config, state, actions, irAConsulta, irA } = useReservar()
  const { hoyISO, isoDeshabilitado, disabledMatcher } = useRestriccionesFechas(config)
  const modos = MODOS.filter((m) => config?.tipos_alquiler_web?.includes(m))
  const [modo, setModo] = useState(() =>
    modos.includes(state.fechas.tipoAlquiler) ? state.fechas.tipoAlquiler : (modos[0] ?? 'dia'),
  )
  const [rango, setRango] = useState(() =>
    state.fechas.tipoAlquiler === 'periodo'
      ? { from: isoADate(state.fechas.desde), to: isoADate(state.fechas.hasta) }
      : undefined,
  )
  const [error, setError] = useState('')
  const { desde, hasta } = state.fechas
  const fechasListas = !!desde && !!hasta && state.fechas.tipoAlquiler === modo
  const capacidades = useCapacidades(fechasListas ? desde : null, fechasListas ? hasta : null, hoyISO)
  const precios = usePrecios(fechasListas ? state.fechas : { desde: null, hasta: null, tipoAlquiler: null })
  const max = config?.max_unidades_por_reserva ?? 1

  function elegirModo(nuevo) {
    if (nuevo === modo) return
    setModo(nuevo)
    setError('')
    setRango(undefined)
    actions.setFechas({ desde: null, hasta: null, tipoAlquiler: null })
  }

  function aplicar(fechas) {
    setError('')
    if (!fechas) {
      actions.setFechas({ desde: null, hasta: null, tipoAlquiler: null })
      return
    }
    const errorTipo = errorTipoAlquiler(config, fechas.tipoAlquiler)
    if (errorTipo) {
      setError(errorTipo)
      return
    }
    actions.setFechas(fechas)
  }

  function elegirDia(date) {
    const iso = dateAIso(date)
    aplicar(iso ? { desde: iso, hasta: iso, tipoAlquiler: 'dia' } : null)
  }

  function moverDia(delta) {
    const dia = sumarDiasISO(desde, delta)
    if (!isoDeshabilitado(dia)) aplicar({ desde: dia, hasta: dia, tipoAlquiler: 'dia' })
  }

  function elegirRango(r) {
    setRango(r)
    const d = dateAIso(r?.from)
    const h = dateAIso(r?.to)
    aplicar(d && h && h > d ? { desde: d, hasta: h, tipoAlquiler: 'periodo' } : null)
  }

  // Por tipo: capacidad, unidades que hacen falta, precio y si se puede elegir.
  const opciones = useMemo(
    () =>
      TIPOS.map((t) => {
        const capacidad = capacidades?.[t.id] ?? null
        const necesarias = capacidad ? unidadesNecesarias(state.personas, capacidad) : 1
        const precio = precios.valor ? precios.valor[t.id] : undefined
        const grupoGrande = necesarias > max
        const sinTarifa = fechasListas && precio === null
        const existe = !capacidades || capacidad !== null
        return {
          ...t,
          capacidad,
          necesarias,
          precio,
          grupoGrande,
          sinTarifa,
          deshabilitada: !existe || sinTarifa || grupoGrande,
        }
      }),
    [capacidades, precios.valor, state.personas, max, fechasListas],
  )

  const elegida = opciones.find((o) => o.id === state.tipo)
  const sinTarifaTodo = fechasListas && precios.valor && opciones.every((o) => o.precio === null)
  const puedeSeguir = fechasListas && !!elegida && !elegida.deshabilitada && !precios.cargando && !error

  function verLugares() {
    if (!puedeSeguir) return
    irA('lugar')
  }

  const porDia = modo === 'dia'
  const anteriorDeshabilitado = !desde || isoDeshabilitado(sumarDiasISO(desde, -1))
  const siguienteDeshabilitado = !desde || isoDeshabilitado(sumarDiasISO(desde, 1))
  const resumen = fechasListas
    ? resumenFechas(desde, hasta)
    : !porDia && rango?.from && !rango?.to
      ? FECHAS_FALTA_HASTA
      : ''

  // Una sola card sin scroll: a la izquierda (arriba en mobile) el calendario,
  // que toma el alto que queda (6 semanas fijas, días de 32 a 48px según el
  // alto, ver reservar.css); a la derecha personas, tipo y el botón.
  return (
    <div className="rv-card rv-fechas" data-paso-fechas>
      <section className="rv-col-calendario">
        <div className="rv-bloque-titulo">
          <h2>{FECHAS_TITULO}</h2>
          {modos.length > 1 && (
            <div className="tabs rv-segmented" role="group" aria-label="Día o período">
              {modos.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={m === modo ? 'tab active' : 'tab'}
                  aria-pressed={m === modo}
                  onClick={() => elegirModo(m)}
                >
                  {FECHAS_MODO[m]}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="rv-ayuda rv-ayuda-fechas">{FECHAS_AYUDA[modo]}</p>

        <div className="rdp-reservas rv-calendario">
          {porDia ? (
            <DayPicker
              mode="single"
              fixedWeeks
              showOutsideDays
              locale={es}
              weekStartsOn={1}
              selected={isoADate(desde)}
              defaultMonth={isoADate(desde) ?? isoADate(hoyISO)}
              disabled={disabledMatcher}
              onSelect={elegirDia}
            />
          ) : (
            <DayPicker
              mode="range"
              min={1}
              fixedWeeks
              showOutsideDays
              locale={es}
              weekStartsOn={1}
              selected={rango}
              defaultMonth={isoADate(desde) ?? isoADate(hoyISO)}
              disabled={disabledMatcher}
              onSelect={elegirRango}
            />
          )}
        </div>

        <div className="rv-resumen-fechas">
          {porDia && (
            <button type="button" className="rv-flecha" onClick={() => moverDia(-1)} disabled={anteriorDeshabilitado} aria-label="Día anterior">
              <ChevronLeft size={16} />
            </button>
          )}
          <span data-resumen-fechas aria-live="polite">{resumen}</span>
          {porDia && (
            <button type="button" className="rv-flecha" onClick={() => moverDia(1)} disabled={siguienteDeshabilitado} aria-label="Día siguiente">
              <ChevronRight size={16} />
            </button>
          )}
        </div>
        {error && <p className="rv-error">{error}</p>}
        {precios.error && <p className="rv-error">{FECHAS_ERROR_CONSULTA}</p>}
      </section>

      <section className="rv-col-datos">
        <div className="rv-personas">
          <h2>{PERSONAS_TITULO}</h2>
          <div className="rv-contador">
            <button
              type="button"
              onClick={() => actions.setPersonas(state.personas - 1)}
              disabled={state.personas <= 1}
              aria-label="Una persona menos"
            >
              <Minus size={16} />
            </button>
            <span aria-live="polite" data-personas>
              {state.personas}
            </span>
            <button type="button" onClick={() => actions.setPersonas(state.personas + 1)} aria-label="Una persona más">
              <Plus size={16} />
            </button>
          </div>
        </div>

        <h2 className="rv-titulo-tipos">{TIPO_TITULO}</h2>
        <div className="lower-cards rv-tipos" role="radiogroup" aria-label={TIPO_TITULO}>
          {opciones.map((o) => {
            const activa = state.tipo === o.id
            return (
              <div key={o.id} className="rv-tipo-wrap">
                <button
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  disabled={o.deshabilitada}
                  onClick={() => actions.setTipo(o.id)}
                  className={`rv-tipo${activa ? ' activa' : ''}`}
                  data-tipo={o.id}
                >
                  <article>
                    <div className={`card-icon ${o.color} rv-card-emoji`} aria-hidden="true">
                      {UNIDAD_EMOJI[o.id]}
                    </div>
                    <div className="rv-tipo-texto">
                      <span>
                        {TIPO_NOMBRE[o.id]}
                        {o.capacidad && <em className="rv-tipo-cap">{TIPO_HASTA(o.capacidad)}</em>}
                      </span>
                      <h3>{o.capacidad ? TIPO_UNIDAD[o.id](o.capacidad) : TIPO_NOMBRE[o.id]}</h3>
                      <p data-precio-tipo>
                        {!fechasListas
                          ? TIPO_ELEGI_FECHAS
                          : precios.cargando
                            ? TIPO_CONSULTANDO
                            : o.sinTarifa
                              ? TIPO_SIN_TARIFA
                              : o.precio != null
                                ? (
                                    <>
                                      <strong>{formatoPesos(o.precio * Math.min(o.necesarias, max))}</strong> {TIPO_PRECIO_EFECTIVO}
                                      {o.necesarias > 1 && !o.grupoGrande && ` · ${TIPO_POR_UNIDADES(o.necesarias, o.id)}`}
                                    </>
                                  )
                                : ''}
                      </p>
                    </div>
                  </article>
                </button>
                {o.grupoGrande && (
                  <p className="rv-aviso-tipo" data-grupo-grande={o.id}>
                    {TIPO_GRUPO_GRANDE(max, o.id)}{' '}
                    <button type="button" onClick={() => irAConsulta('grupo_grande')}>
                      {TIPO_CONSULTAR}
                    </button>
                  </p>
                )}
              </div>
            )
          })}
        </div>
        {sinTarifaTodo && (
          <p className="rv-aviso-tipo">
            {MENSAJE_SIN_TARIFA}{' '}
            <button type="button" onClick={() => irAConsulta('sin_disponibilidad')}>
              {TIPO_CONSULTAR}
            </button>
          </p>
        )}

        <div className="rv-acciones">
          <button type="button" className="rv-link" onClick={() => irAConsulta('temporada')}>
            {LINK_CONSULTA_TEMPORADA}
          </button>
          <button type="button" className="yellow-button rv-cta" onClick={verLugares} disabled={!puedeSeguir} data-ver-lugares>
            {FECHAS_CTA} <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}
