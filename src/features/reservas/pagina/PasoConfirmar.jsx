import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Phone, Sparkles, Users } from 'lucide-react'
import { cotizar, crearReservaPublica, obtenerDisponibilidad, ReservaApiError } from '../api'
import { telefonoE164 } from '../telefono'
import { formatoPesos, resumenFechas } from '../fechas'
import {
  CHECKBOX_SUJETO_A_DISPONIBILIDAD,
  CONFIRMAR_BOTON,
  CONFIRMAR_CALCULANDO,
  CONFIRMAR_CAMBIAR,
  CONFIRMAR_ENVIANDO,
  CONFIRMAR_FALTA_DATOS,
  CONFIRMAR_FALTA_SESION,
  CONFIRMAR_MEJOR_TARIFA,
  CONFIRMAR_PAGO,
  CONFIRMAR_PAGO_AYUDA,
  CONFIRMAR_RESUMEN,
  CONSULTAR,
  RESUMEN_PERSONAS,
  FECHAS_MODO,
  MENSAJE_SUJETO_A_DISPONIBILIDAD,
  MENSAJE_UNIDAD_TOMADA,
  PAGO_AVISO_CONFIRMAR,
  PAGO_BOTON,
  PAGO_CHIP_SIMULACION,
  PAGO_CONCEPTO,
  PAGO_OPCION,
  PERSONAS_TEXTO,
  SESION_VENCIDA,
  mensajeDeError,
} from '../mensajes'
import { pagoOnlineSimulado } from '../../pagos/proveedorPagos'
import { METODO_PAGO_ONLINE } from '../persistenciaFlow'
import TusDatos from './TusDatos'
import { unidadesConEmoji } from '../../cuenta/datosCuenta'
import { useReservar } from './useFlowReservar'

const METODOS = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
  { id: 'mercado_pago', label: 'Mercado Pago' },
  { id: 'tarjeta_debito', label: 'Tarjeta de débito' },
  { id: 'tarjeta_credito', label: 'Tarjeta de crédito' },
]


/**
 * Paso 3 — Confirmar, en una sola pantalla con la grilla de Mi cuenta: a la
 * izquierda el resumen (estilo .qr-card) y a la derecha, en orden, Tus datos,
 * Cómo pagás, el checkbox obligatorio y "Confirmar reserva". Misma lógica que
 * los Pasos 4 y 5 del flujo anterior y los mismos mapeos de error de api.js.
 */
export default function PasoConfirmar() {
  const { config, state, actions, cuentaCliente, obtenerToken, irAConsulta, irA } = useReservar()
  const [precios, setPrecios] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [errorOfreceConsulta, setErrorOfreceConsulta] = useState(false)
  const revisadoRef = useRef(false)

  const { principal, sugerida } = state.unidades
  const cantidadUnidades = 1 + (sugerida ? 1 : 0)
  const { desde, hasta, tipoAlquiler } = state.fechas
  const { sesion, cuenta } = cuentaCliente
  const vinculo = cuenta?.vinculo
  // Cliente reconocido: los datos salen del vínculo, no del form. El email
  // nunca se manda (crear-reserva-publica lo toma del JWT), pero nombre,
  // apellido y teléfono siguen siendo obligatorios en el schema zod de la
  // Edge Function.
  const clienteCuenta = vinculo === 'confirmado' ? cuenta.cliente : null
  const datosListos = !!sesion && !!cuenta && (vinculo === 'confirmado' || vinculo === 'pendiente')
  const metodo = state.metodoPago

  // Lo elegido puede haberse ocupado mientras el cliente estaba en Google (o
  // en otra pestaña): misma regla que el plano en vivo.
  useEffect(() => {
    if (revisadoRef.current || !principal) return
    revisadoRef.current = true
    let vivo = true
    obtenerDisponibilidad(desde, hasta)
      .then((unidades) => {
        if (!vivo) return
        const sigueLibre = (u) => {
          if (!u) return true
          const actual = unidades.find((x) => x.unidad_id === u.unidad_id)
          return !!actual && !actual.bloqueada
        }
        if (!sigueLibre(principal) || !sigueLibre(sugerida)) {
          actions.quitarUnidades()
          actions.setAvisoLugar(MENSAJE_UNIDAD_TOMADA)
          irA('lugar', { replace: true })
        }
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Precio de cada método (cotizar × unidades), del más barato al más caro.
  useEffect(() => {
    if (!principal) return
    let cancelado = false
    Promise.all(
      METODOS.map(async (m) => {
        const unitario = await cotizar(principal.tipo, tipoAlquiler, m.id, desde, hasta)
        return unitario == null ? null : { ...m, precio: unitario * cantidadUnidades }
      }),
    )
      .then((resultados) => {
        if (cancelado) return
        const disponibles = resultados.filter(Boolean).sort((a, b) => a.precio - b.precio)
        setPrecios(disponibles)
        const valido = disponibles.some((m) => m.id === metodo) || (metodo === METODO_PAGO_ONLINE && pagoOnlineSimulado)
        if (disponibles.length > 0 && !valido) actions.setMetodoPago(disponibles[0].id)
      })
      .catch(() => !cancelado && setPrecios([]))
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [principal, tipoAlquiler, desde, hasta, cantidadUnidades])

  async function confirmar() {
    if (!datosListos || !state.aceptaCondiciones || !metodo) return
    setEnviando(true)
    setErrorMsg('')
    try {
      const token = await obtenerToken()
      const resultado = await crearReservaPublica({
        tipoAlquiler,
        desde,
        hasta,
        personas: state.personas,
        tipoUnidad: principal.tipo,
        unidadIds: [principal, sugerida].filter(Boolean).map((u) => u.unidad_id),
        metodoPago: metodo,
        cliente: {
          nombre: clienteCuenta?.nombre ?? state.datos.nombre,
          apellido: clienteCuenta?.apellido ?? state.datos.apellido,
          telefonoE164: telefonoE164(clienteCuenta?.telefono ?? state.datos.telefono),
          email: null,
          dni: clienteCuenta ? null : state.datos.dni || null,
        },
        leadId: state.leadId,
        turnstileToken: token,
      })
      actions.setResultado(resultado)
      irA('listo', { replace: true })
    } catch (err) {
      const codigo = err instanceof ReservaApiError ? err.codigo : 'interno'
      if (codigo === 'unidad_no_disponible') {
        actions.quitarUnidades()
        actions.setAvisoLugar(MENSAJE_UNIDAD_TOMADA)
        irA('lugar')
        return
      }
      if (codigo === 'sin_tarifa') {
        irA('fechas')
        return
      }
      if (codigo === 'reservas_desactivadas') {
        actions.setEstado('pausadas')
        return
      }
      // 401: la sesión venció o se cerró en otra pestaña. Vuelve a "Tus
      // datos" con el aviso y todo lo demás intacto.
      if (codigo === 'login_requerido') {
        actions.setAvisoSesion(SESION_VENCIDA)
        document.getElementById('tus-datos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      setErrorOfreceConsulta(codigo === 'limite_por_telefono' || codigo === 'limite_por_cuenta')
      setErrorMsg(mensajeDeError(codigo))
    } finally {
      setEnviando(false)
    }
  }

  if (!principal) return null

  const hora = config?.hora_corte_noshow?.slice(0, 5) ?? '12:00'
  const puedeConfirmar = datosListos && state.aceptaCondiciones && !!metodo && !enviando

  // Pago online simulado (VITE_PAGO_ONLINE_MODO=simulado): el monto es el de
  // cotizar con el método `mercado_pago`; si no hubiera tarifa para ese
  // método, el de transferencia. No crea reserva, no pide Turnstile y no
  // llama a ninguna Edge Function: solo abre el checkout simulado.
  const precioOnline = pagoOnlineSimulado
    ? (precios?.find((m) => m.id === 'mercado_pago')?.precio ?? precios?.find((m) => m.id === 'transferencia')?.precio ?? null)
    : null
  const pagaOnline = pagoOnlineSimulado && metodo === METODO_PAGO_ONLINE && precioOnline != null
  const puedePagar = datosListos && pagaOnline

  function pagarOnline() {
    if (!puedePagar) return
    const unidades = unidadesConEmoji([principal, sugerida].filter(Boolean))
    const fechas = resumenFechas(desde, hasta).split(' · ')[0]
    const personas = PERSONAS_TEXTO(state.personas)
    actions.iniciarPago({ monto: precioOnline, concepto: PAGO_CONCEPTO(unidades, fechas, personas), referencia: 'SIMULACION' })
    irA('pago')
  }

  return (
    <div className="account-grid rv-confirmar" data-paso-confirmar>
      <aside className="qr-card rv-resumen" data-resumen-reserva>
        <div className="qr-heading">
          <div className="mini-mark">
            <Sparkles size={14} strokeWidth={2.5} />
          </div>
          <span>{CONFIRMAR_RESUMEN}</span>
        </div>
        <div className="qr-code rv-resumen-unidades">{unidadesConEmoji([principal, sugerida].filter(Boolean))}</div>
        <dl className="rv-resumen-datos">
          <div>
            <dt>
              <CalendarDays size={13} /> {FECHAS_MODO[tipoAlquiler] ?? ''}
            </dt>
            <dd>{resumenFechas(desde, hasta)}</dd>
          </div>
          <div>
            <dt>
              <Users size={13} /> {RESUMEN_PERSONAS}
            </dt>
            <dd>{state.personas}</dd>
          </div>
        </dl>
        <div className="qr-divider" />
        <Link to="/reservar/lugar" className="copy-button" data-cambiar-lugar>
          {CONFIRMAR_CAMBIAR}
        </Link>
      </aside>

      {/* Mobile: el resumen es una franja de una línea arriba. */}
      <div className="rv-resumen-franja" data-resumen-franja>
        <span>
          {unidadesConEmoji([principal, sugerida].filter(Boolean))} · {resumenFechas(desde, hasta).split(' · ')[0]} · {PERSONAS_TEXTO(state.personas)}
        </span>
        <Link to="/reservar/lugar" data-cambiar-lugar>
          {CONFIRMAR_CAMBIAR}
        </Link>
      </div>

      {/* El panel scrollea por dentro solo si no entra; el botón queda fijo. */}
      <div className="dashboard-panel rv-panel" data-panel-confirmar>
        <TusDatos state={state} actions={actions} obtenerToken={obtenerToken} cuentaCliente={cuentaCliente} />

        <section className="rv-seccion" aria-labelledby="titulo-como-pagas" data-como-pagas>
          <h2 id="titulo-como-pagas">{CONFIRMAR_PAGO}</h2>
          <p className="rv-ayuda">{CONFIRMAR_PAGO_AYUDA}</p>
          {precios === null ? (
            <p className="rv-ayuda">{CONFIRMAR_CALCULANDO}</p>
          ) : (
            <div className="rv-metodos" role="radiogroup" aria-label={CONFIRMAR_PAGO}>
              {precios.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={metodo === m.id}
                  onClick={() => actions.setMetodoPago(m.id)}
                  className={`rv-metodo${metodo === m.id ? ' activa' : ''}`}
                  data-metodo={m.id}
                >
                  <span className="rv-metodo-nombre">
                    {m.label}
                    {i === 0 && <span className="qr-badge">{CONFIRMAR_MEJOR_TARIFA}</span>}
                  </span>
                  <strong>{formatoPesos(m.precio)}</strong>
                </button>
              ))}
              {precioOnline != null && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={metodo === METODO_PAGO_ONLINE}
                  onClick={() => actions.setMetodoPago(METODO_PAGO_ONLINE)}
                  className={`rv-metodo rv-metodo-online${metodo === METODO_PAGO_ONLINE ? ' activa' : ''}`}
                  data-metodo={METODO_PAGO_ONLINE}
                >
                  <span className="rv-metodo-nombre">
                    {PAGO_OPCION}
                    <span className="qr-badge neutral rv-chip-simulacion" data-chip-simulacion>
                      {PAGO_CHIP_SIMULACION}
                    </span>
                  </span>
                  <strong>{formatoPesos(precioOnline)}</strong>
                </button>
              )}
            </div>
          )}
        </section>

        {pagaOnline ? (
          <section className="rv-seccion rv-condiciones">
            <p className="rv-aviso-simulacion" data-aviso-simulacion>
              {PAGO_AVISO_CONFIRMAR}
            </p>
          </section>
        ) : (
          <section className="rv-seccion rv-condiciones">
            <p>{MENSAJE_SUJETO_A_DISPONIBILIDAD(hora)}</p>
            <label>
              <input
                type="checkbox"
                checked={state.aceptaCondiciones}
                onChange={(e) => actions.setAceptaCondiciones(e.target.checked)}
              />
              <span>{CHECKBOX_SUJETO_A_DISPONIBILIDAD}</span>
            </label>
          </section>
        )}

        {errorMsg && (
          <div className="rv-error-caja rv-error-confirmar" role="alert">
            <span>{errorMsg}</span>
            {errorOfreceConsulta ? (
              <button type="button" onClick={() => irAConsulta('contacto')}>
                {CONSULTAR}
              </button>
            ) : (
              <a href="https://wa.me/542235765482" target="_blank" rel="noopener noreferrer">
                <Phone size={12} /> WhatsApp
              </a>
            )}
          </div>
        )}

      </div>
      <div className="rv-confirmar-accion">
        {!datosListos && !cuentaCliente.cargando && (
          <p className="rv-ayuda">{sesion ? CONFIRMAR_FALTA_DATOS : CONFIRMAR_FALTA_SESION}</p>
        )}
        {pagaOnline ? (
          <button type="button" className="yellow-button rv-cta" onClick={pagarOnline} disabled={!puedePagar} data-pagar-online>
            {PAGO_BOTON(formatoPesos(precioOnline))}
          </button>
        ) : (
          <button type="button" className="yellow-button rv-cta" onClick={confirmar} disabled={!puedeConfirmar} data-confirmar-reserva>
            {enviando ? CONFIRMAR_ENVIANDO : CONFIRMAR_BOTON}
          </button>
        )}
      </div>
    </div>
  )
}
