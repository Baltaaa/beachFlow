import { useState } from 'react'
import { completarCuenta } from './auth'
import { telefonoE164, telefonoValido } from '../reservas/telefono'
import { CUENTA_EMAIL_FIJO, CUENTA_GUARDAR, CUENTA_GUARDANDO, CUENTA_NINGUNO_BAJADA, CUENTA_NINGUNO_TITULO, mensajeDeError } from '../reservas/mensajes'
import SelectorUnidad from '../pedidos/SelectorUnidad'
import { errorUnidad } from '../pedidos/unidades'

export const UNIDAD_PREGUNTA = '¿En qué carpa o sombrilla estás hoy?'
export const UNIDAD_AYUDA = 'Nos ayuda a encontrar tu reserva'

function validarDni(dni) {
  return dni.trim() === '' || /^\d{7,8}$/.test(dni.trim())
}

/**
 * Formulario de "completar datos" (vínculo 'ninguno') → completar_cuenta().
 * Lo usan /reservar/confirmar (TusDatos, sin unidad: el comportamiento allá
 * es idéntico al de antes) y Mi Prius (con la unidad, regla 2b).
 *
 * Lo del contenedor queda en el contenedor: los datos (`datos`/`onCambiar`,
 * en reservar es el flow con actions.setDatos), los avisos de arriba
 * (`avisos`) y qué hacer con la respuesta (`onResultado`, que recibe el jsonb
 * de completar_cuenta() con ok !== false). Los errores de un campo se
 * muestran acá; el error general se pasa con `onErrorGeneral`.
 *
 * `conUnidad`: suma "¿En qué carpa o sombrilla estás hoy?" (opcional). Se
 * manda como unidad_tipo/unidad_numero solo si está completa.
 */
export default function FormCompletarCuenta({
  datos,
  onCambiar,
  email,
  encabezado = null,
  avisos = null,
  bajada = CUENTA_NINGUNO_BAJADA,
  onErrorGeneral,
  onResultado,
  conUnidad = false,
  unidad = null,
  onUnidad,
  rangos,
}) {
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  function cambiar(campo, valor) {
    onCambiar(campo, valor)
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }))
  }

  async function enviar(e) {
    e.preventDefault()
    const nuevos = {}
    if (!datos.nombre.trim()) nuevos.nombre = 'El nombre es obligatorio.'
    if (!datos.apellido.trim()) nuevos.apellido = 'El apellido es obligatorio.'
    if (!datos.telefono.trim()) nuevos.telefono = 'El teléfono es obligatorio.'
    else if (!telefonoValido(datos.telefono)) nuevos.telefono = 'Formato de teléfono no válido.'
    if (!validarDni(datos.dni)) nuevos.dni = 'El DNI debe tener 7 u 8 dígitos.'
    if (conUnidad) {
      const errU = errorUnidad(unidad, rangos, { opcional: true })
      if (errU) nuevos.unidad = errU
    }
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0) return

    setGuardando(true)
    onErrorGeneral('')
    try {
      const conUnidadCompleta = conUnidad && unidad?.tipo && String(unidad?.numero ?? '').trim()
      const resultado = await completarCuenta({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        telefonoE164: telefonoE164(datos.telefono),
        dni: datos.dni.trim(),
        ...(conUnidadCompleta ? { unidadTipo: unidad.tipo, unidadNumero: Number(unidad.numero) } : {}),
      })
      if (!resultado || resultado.ok === false) {
        const codigo = resultado?.error ?? 'interno'
        if (codigo === 'datos_invalidos' && resultado?.campos) {
          setErrores({
            nombre: resultado.campos.nombre,
            apellido: resultado.campos.apellido,
            telefono: resultado.campos.telefono_e164,
            dni: resultado.campos.dni,
            unidad: resultado.campos.unidad,
          })
        }
        onErrorGeneral(resultado?.mensaje ?? mensajeDeError(codigo))
        return
      }
      onResultado(resultado)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form data-datos="ninguno" onSubmit={enviar} noValidate>
      {encabezado}
      <h3 className="rv-subtitulo">{CUENTA_NINGUNO_TITULO}</h3>
      <p className="rv-ayuda">{bajada}</p>
      {avisos}
      <div className="rv-campos">
        <Campo label="Nombre" error={errores.nombre}>
          <input type="text" value={datos.nombre} onChange={(e) => cambiar('nombre', e.target.value)} aria-invalid={!!errores.nombre} />
        </Campo>
        <Campo label="Apellido" error={errores.apellido}>
          <input type="text" value={datos.apellido} onChange={(e) => cambiar('apellido', e.target.value)} aria-invalid={!!errores.apellido} />
        </Campo>
        <Campo label="Teléfono / WhatsApp" error={errores.telefono}>
          <input
            type="tel"
            value={datos.telefono}
            onChange={(e) => cambiar('telefono', e.target.value)}
            placeholder="Ej. +54 223 576 5482"
            aria-invalid={!!errores.telefono}
          />
        </Campo>
        <Campo label="DNI (opcional)" error={errores.dni}>
          <input
            type="text"
            inputMode="numeric"
            value={datos.dni}
            onChange={(e) => cambiar('dni', e.target.value)}
            placeholder="Ej. 30123456"
            aria-invalid={!!errores.dni}
          />
        </Campo>
        {conUnidad && (
          <div className="rv-campo ancho" data-campo-unidad>
            <SelectorUnidad
              id="completar-unidad"
              etiqueta={UNIDAD_PREGUNTA}
              ayuda={UNIDAD_AYUDA}
              valor={unidad ?? { tipo: null, numero: '' }}
              onCambiar={(u) => {
                onUnidad(u)
                if (errores.unidad) setErrores((prev) => ({ ...prev, unidad: undefined }))
              }}
              error={errores.unidad}
            />
          </div>
        )}
        <Campo label="Correo electrónico" ayuda={CUENTA_EMAIL_FIJO} ancho>
          <input type="email" value={email ?? ''} readOnly disabled />
        </Campo>
      </div>
      <button type="submit" className="yellow-button rv-guardar" disabled={guardando}>
        {guardando ? CUENTA_GUARDANDO : CUENTA_GUARDAR}
      </button>
    </form>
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
