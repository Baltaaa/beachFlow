import '../../styles/selector-unidad.css'
import { TIPOS_UNIDAD, etiquetaUnidad } from './unidades'

/**
 * "Carpa | Sombrilla" + número. Lo usan el checkout del pedido (tema crema,
 * La Boyita) y el formulario de completar datos de Mi Prius (tema claro).
 * `opciones`: unidades de hoy para elegir con un toque (cliente confirmado
 * con más de una). La validación la hace quien lo usa (errorUnidad).
 */
export default function SelectorUnidad({ id, etiqueta, ayuda, valor, onCambiar, error, opciones = [], tema = 'claro', grande = false }) {
  const tipo = valor?.tipo ?? null
  const numero = valor?.numero ?? ''
  return (
    <div className={`sel-unidad tema-${tema}${grande ? ' grande' : ''}`} data-selector-unidad>
      <span className="sel-unidad-label" id={`${id}-label`}>
        {etiqueta}
      </span>
      {opciones.length > 0 && (
        <div className="sel-unidad-chips" role="group" aria-label="Tus unidades de hoy">
          {opciones.map((o) => {
            const activa = o.tipo === tipo && String(o.numero) === String(numero)
            return (
              <button key={`${o.tipo}-${o.numero}`} type="button" aria-pressed={activa} onClick={() => onCambiar({ tipo: o.tipo, numero: String(o.numero) })}>
                {etiquetaUnidad(o)}
              </button>
            )
          })}
        </div>
      )}
      <div className="sel-unidad-fila">
        <div className="sel-unidad-seg" role="radiogroup" aria-labelledby={`${id}-label`}>
          {TIPOS_UNIDAD.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tipo === t.id}
              onClick={() => onCambiar({ tipo: t.id, numero })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={4}
          placeholder="N.º"
          aria-label={tipo ? `Número de ${tipo}` : 'Número'}
          aria-invalid={!!error}
          aria-describedby={error || ayuda ? `${id}-nota` : undefined}
          value={numero}
          onChange={(e) => onCambiar({ tipo, numero: e.target.value.replace(/\D/g, '') })}
        />
      </div>
      {error ? (
        <small id={`${id}-nota`} className="sel-unidad-error" role="alert">
          {error}
        </small>
      ) : ayuda ? (
        <small id={`${id}-nota`}>{ayuda}</small>
      ) : null}
    </div>
  )
}
