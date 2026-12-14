import { useCallback, useEffect, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import { guardarLeadReserva } from '../api'
import { guardarFlow } from '../persistenciaFlow'
import { telefonoE164, telefonoLegible, telefonoValido } from '../telefono'
import { completarCuenta, iniciarSesionGoogle } from '../../cuenta/auth'
import BotonGoogle from '../../cuenta/BotonGoogle'
import {
  CONFIRMAR_DATOS,
  CUENTA_BIENVENIDA,
  CUENTA_CAMBIAR,
  CUENTA_CONECTADO,
  CUENTA_DATO_MAL,
  CUENTA_EMAIL_FIJO,
  CUENTA_GUARDAR,
  CUENTA_GUARDANDO,
  CUENTA_NINGUNO_BAJADA,
  CUENTA_NINGUNO_TITULO,
  CUENTA_NO_VINCULADA,
  CUENTA_PENDIENTE,
  CUENTA_UNIDAD_VIGENTE,
  LOGIN_BOTON,
  LOGIN_ERROR,
  LOGIN_EXPLICACION,
  LOGIN_TITULO,
  LOGIN_USO_DATOS,
  TIPO_NOMBRE,
  mensajeDeError,
} from '../mensajes'

const WHATSAPP = 'https://wa.me/542235765482'

function validarDni(dni) {
  return dni.trim() === '' || /^\d{7,8}$/.test(dni.trim())
}

// "Juan Pérez García" → { nombre: "Juan", apellido: "Pérez García" }
function partirNombreGoogle(completo) {
  const partes = (completo ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return { nombre: '', apellido: '' }
  return { nombre: partes[0], apellido: partes.slice(1).join(' ') }
}

const textoUnidades = (unidades) => (unidades ?? []).map((u) => `${TIPO_NOMBRE[u.tipo] || u.tipo} ${u.numero}`).join(' + ')

/**
 * "Tus datos" de Confirmar: la misma lógica que el Paso 4 del flujo anterior.
 * - Sin sesión: BotonGoogle y los dos textos de uso de datos, ningún campo.
 * - confirmado: los datos en solo lectura (la web nunca edita un cliente
 *   existente, regla D5 de priusApp).
 * - ninguno: el form y completar_cuenta(), usando SU respuesta como cuenta.
 * - pendiente: su aviso, sin datos del cliente existente.
 * - Con sesión: "Conectado como… · Cambiar cuenta".
 * El lead form_abandonado se dispara al tener sesión, como antes.
 */
export default function TusDatos({ state, actions, obtenerToken, cuentaCliente }) {
  const { sesion, cargando, cuenta, actualizarCuenta, cerrarSesion } = cuentaCliente
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [yendoAGoogle, setYendoAGoogle] = useState(false)
  const [guardandoCuenta, setGuardandoCuenta] = useState(false)
  const datos = state.datos
  const vinculo = cuenta?.vinculo
  const cliente = cuenta?.cliente
  const leadDisparadoRef = useRef(false)
  const prefillRef = useRef(false)

  async function irAGoogle() {
    setErrorGeneral('')
    actions.setAvisoSesion(null)
    setYendoAGoogle(true)
    // Primero el flow entero: el redirect recarga la página y vuelve a
    // /reservar/confirmar?reserva=continuar.
    guardarFlow(state, 'confirmar')
    const { ok } = await iniciarSesionGoogle()
    if (!ok) {
      setYendoAGoogle(false)
      setErrorGeneral(LOGIN_ERROR)
    }
  }

  async function cambiarCuenta() {
    guardarFlow(state, 'confirmar')
    await cerrarSesion()
    await irAGoogle()
  }

  // Cliente reconocido: sus datos son los de la reserva. Solo se copian al
  // flow para el resumen y el payload (que sigue pidiendo nombre, apellido y
  // teléfono).
  useEffect(() => {
    if (vinculo !== 'confirmado' || !cliente) return
    actions.setDatos({
      nombre: cliente.nombre ?? '',
      apellido: cliente.apellido ?? '',
      telefono: cliente.telefono ?? '',
      email: cuenta.email ?? '',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vinculo, cliente])

  // Cuenta nueva: nombre y apellido precargados de Google si vinieron.
  useEffect(() => {
    if (vinculo !== 'ninguno' || prefillRef.current) return
    prefillRef.current = true
    const sugerido = partirNombreGoogle(cuenta?.nombre_google)
    actions.setDatos({
      nombre: datos.nombre || sugerido.nombre,
      apellido: datos.apellido || sugerido.apellido,
      email: cuenta?.email ?? '',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vinculo])

  const dispararLead = useCallback(async () => {
    if (leadDisparadoRef.current) return
    const nombre = `${datos.nombre} ${datos.apellido}`.trim()
    const e164 = telefonoE164(datos.telefono)
    if (!nombre || !e164) return
    leadDisparadoRef.current = true
    try {
      const token = await obtenerToken()
      const resultado = await guardarLeadReserva({
        leadId: state.leadId,
        nombre,
        telefonoE164: e164,
        // El email lo pisa lead-reserva con el de la cuenta de Google.
        email: cuenta?.email ?? null,
        motivo: 'form_abandonado',
        datosForm: {
          fechas: state.fechas,
          personas: state.personas,
          unidades: [state.unidades.principal, state.unidades.sugerida].filter(Boolean).map((u) => u.unidad_id),
          tipo: state.unidades.principal?.tipo,
        },
        turnstileToken: token,
      })
      if (resultado?.lead_id) actions.setLeadId(resultado.lead_id)
    } catch {
      // guardado de lead silencioso: no bloquea al cliente
      leadDisparadoRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos.nombre, datos.apellido, datos.telefono, cuenta, state.leadId])

  useEffect(() => {
    if (!sesion || !cuenta) return
    dispararLead()
  }, [sesion, cuenta, dispararLead])

  function cambiar(campo, valor) {
    actions.setDatos({ [campo]: valor })
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }))
  }

  async function altaCuenta(e) {
    e.preventDefault()
    const nuevos = {}
    if (!datos.nombre.trim()) nuevos.nombre = 'El nombre es obligatorio.'
    if (!datos.apellido.trim()) nuevos.apellido = 'El apellido es obligatorio.'
    if (!datos.telefono.trim()) nuevos.telefono = 'El teléfono es obligatorio.'
    else if (!telefonoValido(datos.telefono)) nuevos.telefono = 'Formato de teléfono no válido.'
    if (!validarDni(datos.dni)) nuevos.dni = 'El DNI debe tener 7 u 8 dígitos.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0) return

    setGuardandoCuenta(true)
    setErrorGeneral('')
    try {
      const resultado = await completarCuenta({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        telefonoE164: telefonoE164(datos.telefono),
        dni: datos.dni.trim(),
      })
      if (!resultado || resultado.ok === false) {
        const codigo = resultado?.error ?? 'interno'
        if (codigo === 'datos_invalidos' && resultado?.campos) {
          setErrores({
            nombre: resultado.campos.nombre,
            apellido: resultado.campos.apellido,
            telefono: resultado.campos.telefono_e164,
            dni: resultado.campos.dni,
          })
        }
        setErrorGeneral(resultado?.mensaje ?? mensajeDeError(codigo))
        return
      }
      // La respuesta de completar_cuenta() es la cuenta nueva (misma forma
      // que mi_cuenta()): se usa directo, sin volver a pedirla.
      if (resultado.vinculo === 'ninguno') {
        setErrorGeneral(CUENTA_NO_VINCULADA)
        return
      }
      actualizarCuenta(resultado)
    } finally {
      setGuardandoCuenta(false)
    }
  }

  const avisos = (
    <>
      {state.avisoSesion && (
        <p className="rv-nota" role="status" data-aviso-sesion>
          {state.avisoSesion}
        </p>
      )}
      {errorGeneral && (
        <p className="rv-error-caja" role="alert">
          {errorGeneral}
        </p>
      )}
    </>
  )

  let cuerpo
  if (cargando) {
    cuerpo = <div className="skeleton rv-sk-datos" aria-label="Cargando tu cuenta" />
  } else if (!sesion) {
    cuerpo = (
      <div className="rv-login" data-datos="sin-sesion">
        <h3>{LOGIN_TITULO}</h3>
        <p>{LOGIN_EXPLICACION}</p>
        {avisos}
        <div className="google-slot">
          <BotonGoogle onClick={irAGoogle} cargando={yendoAGoogle}>
            {LOGIN_BOTON}
          </BotonGoogle>
        </div>
        <p className="rv-letra-chica">{LOGIN_USO_DATOS}</p>
      </div>
    )
  } else {
    const barraCuenta = (
      <div className="rv-conectado">
        <span>{CUENTA_CONECTADO(cuenta?.email ?? sesion.user?.email ?? '')}</span>
        <button type="button" onClick={cambiarCuenta}>
          <LogOut size={12} /> {CUENTA_CAMBIAR}
        </button>
      </div>
    )
    if (vinculo === 'confirmado' && cliente) {
      const unidades = textoUnidades(cuenta.unidades_vigentes)
      cuerpo = (
        <div data-datos="confirmado">
          {barraCuenta}
          {avisos}
          <div className="rv-datos-cliente">
            <h3>{CUENTA_BIENVENIDA(cliente.nombre)}</h3>
            <dl className="detail-data">
              <Dato label="Nombre" valor={`${cliente.nombre ?? ''} ${cliente.apellido ?? ''}`.trim()} />
              <Dato label="Teléfono" valor={telefonoLegible(cliente.telefono)} />
              <Dato label="Email" valor={cliente.email ?? cuenta.email} />
            </dl>
            {unidades && <p className="rv-unidad-vigente">{CUENTA_UNIDAD_VIGENTE(unidades)}</p>}
          </div>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rv-link-chico">
            {CUENTA_DATO_MAL}
          </a>
        </div>
      )
    } else if (vinculo === 'pendiente') {
      cuerpo = (
        <div data-datos="pendiente">
          {barraCuenta}
          {avisos}
          <p className="rv-nota">{CUENTA_PENDIENTE}</p>
        </div>
      )
    } else {
      cuerpo = (
        <form data-datos="ninguno" onSubmit={altaCuenta} noValidate>
          {barraCuenta}
          <h3 className="rv-subtitulo">{CUENTA_NINGUNO_TITULO}</h3>
          <p className="rv-ayuda">{CUENTA_NINGUNO_BAJADA}</p>
          {avisos}
          <div className="rv-campos">
            <Campo label="Nombre" error={errores.nombre}>
              <input type="text" value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} aria-invalid={!!errores.nombre} />
            </Campo>
            <Campo label="Apellido" error={errores.apellido}>
              <input type="text" value={datos.apellido} onChange={(e) => cambiar('apellido', e.target.value)} aria-invalid={!!errores.apellido} />
            </Campo>
            <Campo label="Teléfono / WhatsApp" error={errores.telefono} ancho>
              <input
                type="tel"
                value={datos.telefono}
                onChange={(e) => cambiar('telefono', e.target.value)}
                placeholder="Ej. +54 223 576 5482"
                aria-invalid={!!errores.telefono}
              />
            </Campo>
            <Campo label="Correo electrónico" ayuda={CUENTA_EMAIL_FIJO} ancho>
              <input type="email" value={cuenta?.email ?? ''} readOnly disabled />
            </Campo>
            <Campo label="DNI (opcional)" error={errores.dni} ancho>
              <input
                type="text"
                inputMode="numeric"
                value={datos.dni}
                onChange={(e) => cambiar('dni', e.target.value)}
                placeholder="Ej. 30123456"
                aria-invalid={!!errores.dni}
              />
            </Campo>
          </div>
          <button type="submit" className="yellow-button rv-guardar" disabled={guardandoCuenta}>
            {guardandoCuenta ? CUENTA_GUARDANDO : CUENTA_GUARDAR}
          </button>
        </form>
      )
    }
  }

  return (
    <section className="rv-seccion" id="tus-datos" data-tus-datos aria-labelledby="titulo-tus-datos">
      <h2 id="titulo-tus-datos">{CONFIRMAR_DATOS}</h2>
      {cuerpo}
    </section>
  )
}

function Dato({ label, valor }) {
  if (!valor) return null
  return (
    <div>
      <dt>{label}</dt>
      <dd>{valor}</dd>
    </div>
  )
}

function Campo({ label, error, ayuda, ancho = false, children }) {
  return (
    <label className={`rv-campo${ancho ? ' ancho' : ''}`}>
      <span>{label}</span>
      {children}
      {error ? <small className="rv-error">{error}</small> : ayuda ? <small>{ayuda}</small> : null}
    </label>
  )
}
