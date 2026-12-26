// Vecina de una unidad, calculada en el cliente (12/2026).
//
// `buscar_unidad_vecina` (RPC de priusApp) arranca con fn_exigir_personal():
// es solo para el personal del CRM y ni `anon` ni un cliente con sesión la
// pueden ejecutar (401). Antes de este cambio, un grupo de 7 o más elegía una
// carpa, la RPC fallaba y "Siguiente" quedaba deshabilitado sin aviso.
//
// Esto replica EXACTAMENTE su SQL sobre las unidades que ya devolvió
// disponibilidad_publica (que es lo mismo que la RPC consulta adentro):
//
//   libres: d.tipo = base.tipo AND NOT d.bloqueada AND d.unidad_id <> base
//   ORDER BY (l.fila IS DISTINCT FROM b.fila),            -- misma fila primero
//            abs(coalesce(l.orden,0) - coalesce(b.orden,0)),
//            l.fila,                                       -- ASC, NULLS LAST
//            l.orden                                       -- ASC, NULLS LAST
//   LIMIT 1
//   contigua = (l.fila = b.fila AND abs(l.orden - b.orden) = 1)
//
// Ojo con los null, que son los de Postgres: IS DISTINCT FROM trata dos null
// como iguales (misma fila), pero `=` con un null da null, y contigua null es
// falso.

const distinta = (a, b) => (a ?? null) !== (b ?? null)

// ASC NULLS LAST (el default de Postgres para ASC).
function ascNullsLast(a, b) {
  const na = a == null
  const nb = b == null
  if (na && nb) return 0
  if (na) return 1
  if (nb) return -1
  return a - b
}

/**
 * @param {object} base  la unidad elegida ({ unidad_id, tipo, fila, orden })
 * @param {object[]} unidades  la respuesta de disponibilidad_publica
 * @returns {{ unidad: object, contigua: boolean } | null}
 */
export function buscarVecina(base, unidades) {
  if (!base?.unidad_id || !Array.isArray(unidades)) return null
  const libres = unidades.filter((u) => u.tipo === base.tipo && !u.bloqueada && u.unidad_id !== base.unidad_id)
  if (libres.length === 0) return null

  const ordenBase = base.orden ?? 0
  const ordenadas = [...libres].sort((a, b) => {
    const filaA = distinta(a.fila, base.fila) ? 1 : 0
    const filaB = distinta(b.fila, base.fila) ? 1 : 0
    if (filaA !== filaB) return filaA - filaB
    const dA = Math.abs((a.orden ?? 0) - ordenBase)
    const dB = Math.abs((b.orden ?? 0) - ordenBase)
    if (dA !== dB) return dA - dB
    return ascNullsLast(a.fila, b.fila) || ascNullsLast(a.orden, b.orden)
  })

  const unidad = ordenadas[0]
  const contigua =
    unidad.fila != null &&
    base.fila != null &&
    unidad.fila === base.fila &&
    unidad.orden != null &&
    base.orden != null &&
    Math.abs(unidad.orden - base.orden) === 1
  return { unidad, contigua }
}
