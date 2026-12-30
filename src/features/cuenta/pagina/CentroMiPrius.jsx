import { useEffect, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Clock3, Coffee, House, Lock, QrCode, ShoppingBasket, Sparkles, Ticket, X } from 'lucide-react'
import { useCuentaCliente } from '../useCuentaCliente'
import { iniciarSesionGoogle } from '../auth'
import BotonGoogle from '../BotonGoogle'
import FormCompletarCuenta from '../FormCompletarCuenta'
import { useLocales, useRangosUnidades } from '../../pedidos/hooks'
import { estadoLocal, textoEstadoLocal } from '../../pedidos/horario'
import { nombreCortoLocal } from '../../pedidos/mensaje'
import { leerDatosPedido, nombreDeGoogle, unidadGuardadaDeHoy } from '../../pedidos/datosPedido'
import { eventoDataLayer } from '../../../lib/dataLayer'
import LogoLocal from '../../pedidos/LogoLocal'
import { hoyArgentinaISO } from '../../reservas/fechas'

export const PENDIENTE_CENTRO = 'Estamos confirmando tu cuenta con recepción'
export const COMPLETAR_PENDIENTE = 'Recibimos tus datos. Recepción va a confirmar tu cuenta en breve. Mientras tanto podés pedir al café.'
export const COMPLETAR_CONFLICTO = 'No pudimos identificarte automáticamente. Acercate a recepción con tu DNI.'
const MARCA_QR = 'prius_qr_escaneo'
// La cuenta recién quedó pendiente con el form de acá: se muestra el texto de
// "recibimos tus datos" en vez del aviso genérico.
let recienCompletada = false

/**
 * /mi-prius — entrada pública (a donde lleva el QR de las carpas). Tarjetas en
 * este orden: Pedí a La Boyita, Mercado Playa, Tu unidad, Tus reservas,
 * Actividades y Tu pase Prius. Las personales llevan candado sin sesión; con
 * vínculo pendiente, el aviso de recepción (nada de la ficha). Con
 * ?origen=qr, la del café va destacada.
 * En el celular entra todo en una pantalla, sin scroll (mi-prius.css): los
 * locales a lo ancho y lo personal en 2x2. El form de completar datos no entra
 * ahí: se abre desde su botón y ocupa el lugar de las tarjetas.
 */
export default function CentroMiPrius() {
  const { cuenta, sesion, cargando } = useOutletContext()
  const [params] = useSearchParams()
  const desdeQr = params.get('origen') === 'qr'
  const { locales } = useLocales()
  const boyita = locales?.find((l) => l.id === 'laboyita') ?? null
  const mercado = locales?.find((l) => l.id === 'mercadoplaya') ?? null
  const vinculo = sesion ? cuenta?.vinculo ?? null : null

  // qr_escaneo: una vez por pestaña (un refresh no lo repite). Sin datos personales.
  useEffect(() => {
    if (!desdeQr) return
    try {
      if (window.sessionStorage.getItem(MARCA_QR)) return
      window.sessionStorage.setItem(MARCA_QR, '1')
    } catch {
      // sin sessionStorage se manda igual
    }
    eventoDataLayer('qr_escaneo', { con_sesion: !!sesion })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desdeQr])

  return (
    <div className="mp-centro" data-centro-mi-prius>
      <ArribaCentro sesion={sesion} cuenta={cuenta} cargando={cargando} />

      <div className="mp-tarjetas">
        <TarjetaLocal local={boyita} id="laboyita" titulo="Pedí a La Boyita" bajada="Café, tostados y algo fresco, sin moverte de la carpa." icono={Coffee} destacada={desdeQr} sinDatos={!locales} cafe />
        <TarjetaLocal local={mercado} id="mercadoplaya" titulo="Mercado Playa" bajada="Cocinas a la vista en la esquina de Playa Grande." icono={ShoppingBasket} mercado />
        <TarjetaPersonal a="/mi-prius/unidad" icono={House} titulo="Tu unidad" bajada="Tu carpa o sombrilla y sus fechas." sesion={sesion} vinculo={vinculo} />
        <TarjetaPersonal a="/mi-prius/reservas" icono={Ticket} titulo="Tus reservas" bajada="Las reservas que hiciste online." sesion={sesion} vinculo={vinculo} conPendiente={false} />
        <TarjetaPersonal a="/mi-prius/actividades" icono={Sparkles} titulo="Actividades" bajada="Lo que pasa hoy en el balneario." sesion={sesion} vinculo={vinculo} conPendiente={false} />
        <TarjetaPersonal a="/mi-prius/hoy" icono={QrCode} titulo="Tu pase Prius" bajada="Tu QR para entrar y mostrar en recepción." sesion={sesion} vinculo={vinculo} conPendiente={false} />
      </div>
    </div>
  )
}

/** Arriba de las tarjetas (nunca encima del café): Google, el aviso de pendiente o el form de completar datos. */
function ArribaCentro({ sesion, cuenta, cargando }) {
  const [yendo, setYendo] = useState(false)
  if (!sesion) {
    // En el celular guarda el lugar, para que las tarjetas no salten.
    if (cargando) return <div className="mp-arriba-hueco" aria-hidden="true" />
    return (
      <div className="mp-arriba" data-centro-sin-sesion>
        <div>
          <strong>Entrá con tu cuenta</strong>
          <span>Para ver tu unidad, tus reservas y tu QR. Para pedir al café no hace falta.</span>
        </div>
        <div className="google-slot">
          <BotonGoogle
            onClick={async () => {
              setYendo(true)
              const { ok } = await iniciarSesionGoogle({ volverA: `${window.location.origin}/mi-prius` })
              if (!ok) setYendo(false)
            }}
            cargando={yendo}
          >
            Entrar con Google
          </BotonGoogle>
        </div>
      </div>
    )
  }
  if (!cuenta) return null
  if (cuenta.vinculo === 'pendiente') {
    return (
      <div className="info-strip mp-info" data-aviso-pendiente>
        <div className="info-icon">
          <Clock3 size={19} />
        </div>
        <div>
          {recienCompletada ? (
            <strong>{COMPLETAR_PENDIENTE}</strong>
          ) : (
            <>
              <strong>{PENDIENTE_CENTRO}</strong>
              <span>Mientras tanto podés pedir al café y ver las reservas que hiciste con esta cuenta.</span>
            </>
          )}
        </div>
      </div>
    )
  }
  if (cuenta.vinculo === 'ninguno') return <CompletarCuentaMiPrius sesion={sesion} cuenta={cuenta} />
  return null
}

/** Completar datos dentro de Mi Prius: el form compartido + la unidad (regla 2b). */
function CompletarCuentaMiPrius({ sesion, cuenta }) {
  const { actualizarCuenta } = useCuentaCliente()
  const rangos = useRangosUnidades()
  const [datos, setDatos] = useState(() => {
    const google = nombreDeGoogle(sesion, cuenta)
    const guardado = leerDatosPedido()
    return {
      nombre: guardado?.nombre || google.nombre,
      apellido: guardado?.apellido || google.apellido,
      telefono: '',
      dni: '',
    }
  })
  // La unidad de hoy guardada en este dispositivo (por ejemplo, porque acaba de pedir al café).
  const [unidad, setUnidad] = useState(() => {
    const u = unidadGuardadaDeHoy(leerDatosPedido(), hoyArgentinaISO())
    return u ? { tipo: u.tipo, numero: String(u.numero) } : { tipo: null, numero: '' }
  })
  const [errorGeneral, setErrorGeneral] = useState('')
  const [aviso, setAviso] = useState(null)
  // Solo en el celular: el form arranca cerrado (ver mi-prius.css).
  const [abierto, setAbierto] = useState(false)

  if (aviso === 'conflicto') {
    return (
      <div className="info-strip mp-info" data-completar-conflicto>
        <div className="info-icon">
          <Clock3 size={19} />
        </div>
        <div>
          <strong>{COMPLETAR_CONFLICTO}</strong>
        </div>
      </div>
    )
  }

  return (
    <section className={`mp-completar${abierto ? ' abierto' : ''}`} aria-label="Completá tus datos" data-completar-mi-prius>
      <button type="button" className="mp-completar-boton" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)} data-abrir-completar>
        <span>
          <strong>{abierto ? 'Volver a Mi Prius' : 'Completá tus datos'}</strong>
          {!abierto && <small>Para ver tu unidad y tus reservas.</small>}
        </span>
        {abierto ? <X size={18} /> : <ArrowUpRight size={18} />}
      </button>
      <FormCompletarCuenta
        datos={datos}
        onCambiar={(campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }))}
        email={cuenta?.email}
        bajada="Con estos datos te encontramos en el balneario y ves tu unidad, tus reservas y tu QR."
        avisos={
          errorGeneral ? (
            <p className="rv-error-caja" role="alert">
              {errorGeneral}
            </p>
          ) : null
        }
        onErrorGeneral={setErrorGeneral}
        onResultado={(resultado) => {
          // Conflicto: completar_cuenta() devuelve 'ninguno' (no se crea vínculo).
          if (resultado.vinculo === 'ninguno') {
            setAviso('conflicto')
            return
          }
          if (resultado.vinculo === 'pendiente') recienCompletada = true
          actualizarCuenta(resultado)
        }}
        conUnidad
        unidad={unidad}
        onUnidad={setUnidad}
        rangos={rangos}
      />
    </section>
  )
}

// `sinDatos`: todavía no se sabe si el local está abierto (cargando, o sin
// señal). La Boyita se puede tocar igual y dice "Ver la carta": nunca
// "Próximamente" por una conexión lenta. La carta muestra su estado real.
function TarjetaLocal({ local, id, titulo, bajada, icono, destacada = false, cafe = false, mercado = false, sinDatos = false }) {
  const Icono = icono
  const estado = local ? estadoLocal(local) : null
  const proximamente = !sinDatos && (!local || estado.estado === 'proximamente')
  const clave = sinDatos ? 'cargando' : estado?.estado ?? 'proximamente'
  const cuerpo = (
    <article>
      {/* El logo del local en lugar del ícono; sin archivo, el ícono de siempre. */}
      <LogoLocal
        local={local}
        id={id}
        className="mp-logo-local"
        reemplazo={
          <div className={`card-icon ${cafe ? 'cafe' : mercado ? 'mercado' : 'yellow'}`}>
            <Icono size={19} />
          </div>
        }
      />
      <div>
        <span>{local ? nombreCortoLocal(local) : cafe ? 'La Boyita' : 'Mercado Playa'}</span>
        <h3>{titulo}</h3>
        <p>{bajada}</p>
        <em className={`mp-pill ${clave}`} data-estado-local={clave}>
          {sinDatos ? 'Ver la carta' : local ? textoEstadoLocal(estado) : 'Próximamente'}
        </em>
      </div>
      {!proximamente && <ArrowUpRight size={18} />}
    </article>
  )
  const clase = `mp-tarjeta${cafe ? ' mp-cafe' : ''}${mercado ? ' mp-mercado' : ''}${destacada ? ' destacada' : ''}${proximamente ? ' inactiva' : ''}`
  if (proximamente) {
    return (
      <div className={clase} data-tarjeta-local={id} aria-disabled="true">
        {cuerpo}
      </div>
    )
  }
  return (
    <Link className={clase} to={`/mi-prius/pedir/${id}`} data-tarjeta-local={id}>
      {cuerpo}
    </Link>
  )
}

function TarjetaPersonal({ a, icono, titulo, bajada, sesion, vinculo, conPendiente = true }) {
  const Icono = icono
  const [yendo, setYendo] = useState(false)
  const bloqueada = !sesion
  const pendiente = !!sesion && vinculo === 'pendiente' && conPendiente
  const cuerpo = (
    <article>
      <div className="card-icon blue">{bloqueada ? <Lock size={18} /> : <Icono size={19} />}</div>
      <div>
        <span>{bloqueada ? 'Con tu cuenta' : pendiente ? 'En confirmación' : 'Tu cuenta'}</span>
        <h3>{titulo}</h3>
        <p>{bloqueada ? 'Entrá con Google para verlo.' : pendiente ? PENDIENTE_CENTRO : bajada}</p>
      </div>
      {bloqueada ? <Lock size={16} className="mp-candado" /> : <ArrowUpRight size={18} />}
    </article>
  )
  if (bloqueada) {
    return (
      <button
        type="button"
        className="mp-tarjeta bloqueada"
        data-tarjeta-personal={a}
        disabled={yendo}
        onClick={async () => {
          setYendo(true)
          const { ok } = await iniciarSesionGoogle({ volverA: `${window.location.origin}${a}` })
          if (!ok) setYendo(false)
        }}
      >
        {cuerpo}
      </button>
    )
  }
  return (
    <Link className={`mp-tarjeta${pendiente ? ' pendiente' : ''}`} to={a} data-tarjeta-personal={a}>
      {cuerpo}
    </Link>
  )
}

