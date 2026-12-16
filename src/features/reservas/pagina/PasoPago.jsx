import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Banknote, Clock3, CreditCard, House, Loader2, RotateCcw, Wallet, XCircle } from 'lucide-react'
import TarjetaQR from '../../cuenta/pagina/TarjetaQR'
import { unidadesConEmoji } from '../../cuenta/datosCuenta'
import { CUOTAS, escenariosPara } from '../../pagos/simulador'
import { estadoInterno, iniciarPago } from '../../pagos/proveedorPagos'
import { formatoPesos, hoyArgentinaISO, resumenFechas } from '../fechas'
import {
  LISTO_VOLVER,
  PAGO_APROBADO_BADGE,
  PAGO_APROBADO_TEXTO,
  PAGO_APROBADO_TITULO,
  PAGO_BOTON,
  PAGO_CONCEPTO_LABEL,
  PAGO_CONTINUAR,
  PAGO_CUOTA,
  PAGO_CUOTAS,
  PAGO_CUOTAS_AYUDA,
  PAGO_ESCENARIO_AYUDA,
  PAGO_ESCENARIOS,
  PAGO_ETAPA_DE,
  PAGO_ETAPAS,
  PAGO_MEDIOS,
  PAGO_OPERACION,
  PAGO_PAGAS_CON,
  PAGO_PENDIENTE_TEXTO,
  PAGO_PENDIENTE_TITULO,
  PAGO_PROBAR_OTRO,
  PAGO_PROCESANDO,
  PAGO_QR_PLACEHOLDER,
  PAGO_RECHAZADO_TITULO,
  PAGO_RECHAZOS,
  PAGO_RESUMEN,
  PAGO_SIMULAR_OTRA_RESERVA,
  PAGO_SIMULAR_OTRA_VEZ,
  PAGO_TITULAR,
  PAGO_TOTAL,
  PAGO_VOLVER,
} from '../mensajes'
import { useReservar } from './useFlowReservar'

const ETAPAS = ['resumen', 'medio', 'escenario']
const RUTA_ETAPA = {
  resumen: '/reservar/pago',
  medio: '/reservar/pago/medio',
  escenario: '/reservar/pago/escenario',
  resultado: '/reservar/pago/resultado',
}
const ICONO_MEDIO = { credit_card: CreditCard, debit_card: Banknote, account_money: Wallet }

/**
 * Checkout simulado de Mercado Pago (/reservar/pago, solo con
 * VITE_PAGO_ONLINE_MODO=simulado). Es nuestra pantalla con el estilo de Mi
 * cuenta, no la de Mercado Pago. Resumen → medio → resultado a simular →
 * procesando (2 s) → resultado. Nada sale a la red: ni crear-reserva-publica,
 * ni Turnstile, ni Edge Functions, ni Mercado Pago. Cada etapa es una ruta
 * (el "atrás" vuelve una); el estado vive en memoria y, recargado, Reservar
 * manda de vuelta a Confirmar.
 */
export default function PasoPago() {
  const { etapa: etapaRuta } = useParams()
  const etapa = etapaRuta ?? 'resumen'
  const { state, actions } = useReservar()
  const navigate = useNavigate()
  const pago = state.pago
  const procesando = !!pago?.procesando

  // Mientras procesa no se puede volver: el "atrás" del navegador se deshace.
  useEffect(() => {
    if (!procesando) return
    const quedarse = () => window.history.forward()
    window.addEventListener('popstate', quedarse)
    return () => window.removeEventListener('popstate', quedarse)
  }, [procesando])

  if (!pago) return null
  if (!RUTA_ETAPA[etapa]) return <Navigate to={RUTA_ETAPA.resumen} replace />
  // Saltear etapas (URL a mano o "adelante" del navegador) vuelve a la que falta.
  if ((etapa === 'escenario' || etapa === 'resultado') && !pago.medio) return <Navigate to={RUTA_ETAPA.medio} replace />
  if (etapa === 'resultado' && !pago.respuesta && !procesando) return <Navigate to={RUTA_ETAPA.escenario} replace />

  const ir = (destino, opciones) => navigate(RUTA_ETAPA[destino], opciones)
  const monto = formatoPesos(pago.monto)

  async function pagar() {
    if (procesando || !pago.escenario) return
    actions.setPago({ procesando: true, respuesta: null })
    try {
      const respuesta = await iniciarPago({
        monto: pago.monto,
        concepto: pago.concepto,
        referencia: pago.referencia,
        medio: pago.medio,
        cuotas: pago.medio === 'credit_card' ? pago.cuotas : 1,
        escenario: pago.escenario,
      })
      actions.setPago({ procesando: false, respuesta })
    } catch {
      actions.setPago({ procesando: false, respuesta: { id: null, estado: 'rejected', detalle: 'cc_rejected_other_reason' } })
    }
    ir('resultado')
  }

  if (procesando) {
    return (
      <div className="rv-pago" aria-busy="true" data-pago-etapa="procesando">
        <div className="rv-seccion rv-pago-procesando" role="status">
          <Loader2 size={30} className="rv-spinner" aria-hidden="true" />
          <p>{PAGO_PROCESANDO}</p>
        </div>
      </div>
    )
  }

  if (etapa === 'resultado') {
    return <Resultado pago={pago} state={state} actions={actions} navigate={navigate} ir={ir} />
  }

  const numero = ETAPAS.indexOf(etapa) + 1
  const encabezado = (
    <div className="rv-pago-encabezado">
      <span className="section-kicker">{PAGO_ETAPA_DE(numero, ETAPAS.length)}</span>
      <h2>{PAGO_ETAPAS[etapa]}</h2>
    </div>
  )

  if (etapa === 'resumen') {
    return (
      <div className="rv-pago" data-pago-etapa="resumen">
        <section className="rv-seccion">
          {encabezado}
          <dl className="detail-data">
            <div>
              <dt>{PAGO_CONCEPTO_LABEL}</dt>
              <dd data-pago-concepto>{pago.concepto}</dd>
            </div>
            <div>
              <dt>{PAGO_TOTAL}</dt>
              <dd className="rv-pago-monto" data-pago-monto>
                {monto}
              </dd>
            </div>
          </dl>
          <p className="rv-nota">{PAGO_PAGAS_CON}</p>
          <div className="rv-pago-acciones">
            <button type="button" className="outline-button on-light" onClick={() => navigate('/reservar/confirmar')}>
              <ArrowLeft size={14} /> {PAGO_VOLVER}
            </button>
            <button type="button" className="yellow-button rv-cta" onClick={() => ir('medio')} data-pago-continuar>
              {PAGO_CONTINUAR} <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    )
  }

  if (etapa === 'medio') {
    function elegirMedio(medio) {
      const escenario = escenariosPara(medio).includes(pago.escenario) ? pago.escenario : null
      actions.setPago({ medio, escenario })
    }
    return (
      <div className="rv-pago" data-pago-etapa="medio">
        <section className="rv-seccion">
          {encabezado}
          <div className="rv-metodos" role="radiogroup" aria-label={PAGO_ETAPAS.medio}>
            {Object.keys(PAGO_MEDIOS).map((medio) => {
              const Icono = ICONO_MEDIO[medio]
              const activa = pago.medio === medio
              return (
                <button
                  key={medio}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  onClick={() => elegirMedio(medio)}
                  className={`rv-metodo${activa ? ' activa' : ''}`}
                  data-medio={medio}
                >
                  <span className="rv-metodo-nombre">
                    <Icono size={17} aria-hidden="true" /> {PAGO_MEDIOS[medio]}
                  </span>
                </button>
              )
            })}
          </div>
          {pago.medio === 'credit_card' && (
            <div className="rv-cuotas">
              <span className="rv-cuotas-titulo">{PAGO_CUOTAS}</span>
              <div className="tabs rv-segmented" role="group" aria-label={PAGO_CUOTAS}>
                {CUOTAS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={pago.cuotas === n ? 'tab active' : 'tab'}
                    aria-pressed={pago.cuotas === n}
                    onClick={() => actions.setPago({ cuotas: n })}
                  >
                    {PAGO_CUOTA(n)}
                  </button>
                ))}
              </div>
              <p className="rv-ayuda">{PAGO_CUOTAS_AYUDA}</p>
            </div>
          )}
          <div className="rv-pago-acciones">
            <span className="rv-pago-total">
              {PAGO_TOTAL} <strong>{monto}</strong>
            </span>
            <button type="button" className="yellow-button rv-cta" onClick={() => ir('escenario')} disabled={!pago.medio} data-pago-continuar>
              {PAGO_CONTINUAR} <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    )
  }

  // etapa === 'escenario'
  return (
    <div className="rv-pago" data-pago-etapa="escenario">
      <section className="rv-seccion">
        {encabezado}
        <p className="rv-ayuda">{PAGO_ESCENARIO_AYUDA}</p>
        <div className="rv-metodos" role="radiogroup" aria-label={PAGO_ETAPAS.escenario}>
          {escenariosPara(pago.medio).map((codigo) => {
            const activa = pago.escenario === codigo
            return (
              <button
                key={codigo}
                type="button"
                role="radio"
                aria-checked={activa}
                onClick={() => actions.setPago({ escenario: codigo })}
                className={`rv-metodo${activa ? ' activa' : ''}`}
                data-escenario={codigo}
              >
                <span className="rv-metodo-nombre">{PAGO_ESCENARIOS[codigo]}</span>
                <span className="rv-titular">{PAGO_TITULAR(codigo)}</span>
              </button>
            )
          })}
        </div>
        <div className="rv-pago-acciones">
          <span className="rv-pago-total">
            {PAGO_MEDIOS[pago.medio]}
            {pago.medio === 'credit_card' && ` · ${PAGO_CUOTA(pago.cuotas)}`}
          </span>
          <button type="button" className="yellow-button rv-cta" onClick={pagar} disabled={!pago.escenario} data-pagar-simulado>
            {PAGO_BOTON(monto)}
          </button>
        </div>
      </section>
    </div>
  )
}

function Resultado({ pago, state, actions, navigate, ir }) {
  const { cuentaCliente } = useReservar()
  const estado = estadoInterno(pago.respuesta)

  function volverAlInicio() {
    navigate('/')
    actions.reset()
  }

  if (estado === 'aprobado') {
    const { principal, sugerida } = state.unidades
    function otraReserva() {
      navigate('/reservar')
      actions.reset()
    }
    return (
      <div className="rv-listo-pantalla" data-pago-etapa="resultado" data-pago-resultado="aprobado">
        <div className="account-grid rv-listo">
          <TarjetaQR
            cuenta={cuentaCliente.cuenta}
            sesion={cuentaCliente.sesion}
            hoy={hoyArgentinaISO()}
            simulacion={{ placeholder: PAGO_QR_PLACEHOLDER, badge: PAGO_APROBADO_BADGE }}
          />
          <div className="dashboard-panel">
            <div className="detail-panel rv-listo-panel">
              <span className="section-kicker">{PAGO_APROBADO_BADGE}</span>
              <h2>{PAGO_APROBADO_TITULO}</h2>
              <p className="rv-listo-texto">{PAGO_APROBADO_TEXTO}</p>
              <dl className="detail-data" data-pago-resumen>
                <div>
                  <dt>{PAGO_RESUMEN.unidades}</dt>
                  <dd>{unidadesConEmoji([principal, sugerida].filter(Boolean))}</dd>
                </div>
                <div>
                  <dt>{PAGO_RESUMEN.fechas}</dt>
                  <dd>{resumenFechas(state.fechas.desde, state.fechas.hasta)}</dd>
                </div>
                <div>
                  <dt>{PAGO_RESUMEN.personas}</dt>
                  <dd>{state.personas}</dd>
                </div>
                <div>
                  <dt>{PAGO_RESUMEN.medio}</dt>
                  <dd>{PAGO_MEDIOS[pago.medio]}</dd>
                </div>
                {pago.medio === 'credit_card' && (
                  <div>
                    <dt>{PAGO_RESUMEN.cuotas}</dt>
                    <dd>{PAGO_CUOTA(pago.cuotas)}</dd>
                  </div>
                )}
                <div>
                  <dt>{PAGO_RESUMEN.monto}</dt>
                  <dd>{formatoPesos(pago.monto)}</dd>
                </div>
                <div>
                  <dt>{PAGO_OPERACION}</dt>
                  <dd>{pago.respuesta.id}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
        <div className="rv-listo-acciones">
          <button type="button" className="outline-button on-light" onClick={volverAlInicio}>
            <House size={14} /> {LISTO_VOLVER}
          </button>
          <button type="button" className="yellow-button" onClick={otraReserva} data-simular-otra-reserva>
            <RotateCcw size={14} /> {PAGO_SIMULAR_OTRA_RESERVA}
          </button>
        </div>
      </div>
    )
  }

  const pendiente = estado === 'pendiente'
  return (
    <div className="public-wrap rv-pago" data-pago-etapa="resultado" data-pago-resultado={estado}>
      <div className="empty-state">
        <div className={`empty-icon${pendiente ? '' : ' rv-icono-rechazo'}`}>
          {pendiente ? <Clock3 size={22} strokeWidth={1.8} /> : <XCircle size={22} strokeWidth={1.8} />}
        </div>
        <h2>{pendiente ? PAGO_PENDIENTE_TITULO : PAGO_RECHAZADO_TITULO}</h2>
        <p data-pago-detalle={pago.respuesta.detalle}>
          {pendiente ? PAGO_PENDIENTE_TEXTO : (PAGO_RECHAZOS[pago.respuesta.detalle] ?? PAGO_RECHAZOS.cc_rejected_other_reason)}
        </p>
        <div className="rv-pausadas-acciones">
          <button type="button" className="outline-button on-light" onClick={volverAlInicio}>
            <House size={14} /> {LISTO_VOLVER}
          </button>
          {pendiente ? (
            <button type="button" className="yellow-button" onClick={() => ir('escenario')} data-simular-otra-vez>
              <RotateCcw size={14} /> {PAGO_SIMULAR_OTRA_VEZ}
            </button>
          ) : (
            <button type="button" className="yellow-button" onClick={() => ir('medio')} data-probar-otro-medio>
              {PAGO_PROBAR_OTRO}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
