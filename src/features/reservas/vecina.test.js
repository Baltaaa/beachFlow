import { describe, expect, it } from 'vitest'
import { buscarVecina } from './vecina'

let n = 0
const u = (numero, extra = {}) => ({
  unidad_id: `id-${extra.tipo ?? 'carpa'}-${numero}-${++n}`,
  numero,
  tipo: 'carpa',
  fila: 1,
  orden: numero,
  capacidad: 6,
  bloqueada: false,
  ...extra,
})

describe('buscarVecina (réplica de buscar_unidad_vecina)', () => {
  it('prefiere la misma fila aunque otra fila tenga un orden más cercano', () => {
    const base = u(10)
    const otraFila = u(10, { fila: 2 })
    const mismaFila = u(14)
    expect(buscarVecina(base, [base, otraFila, mismaFila]).unidad).toBe(mismaFila)
  })

  it('en la misma fila elige el menor |Δorden| y marca contigua si es 1', () => {
    const base = u(10)
    const lejos = u(13)
    const pegada = u(11)
    const r = buscarVecina(base, [lejos, base, pegada])
    expect(r.unidad).toBe(pegada)
    expect(r.contigua).toBe(true)
  })

  it('misma fila pero no pegada: contigua false', () => {
    const base = u(10)
    const r = buscarVecina(base, [base, u(12)])
    expect(r.contigua).toBe(false)
  })

  it('si no hay en la misma fila, va a otra fila y no es contigua', () => {
    const base = u(10)
    const otra = u(11, { fila: 2 })
    const r = buscarVecina(base, [base, otra, u(9, { bloqueada: true })])
    expect(r.unidad).toBe(otra)
    expect(r.contigua).toBe(false)
  })

  it('empate de distancia: fila ascendente y después orden ascendente', () => {
    const base = u(10, { fila: 3 })
    const fila5 = u(11, { fila: 5 })
    const fila4 = u(11, { fila: 4 })
    expect(buscarVecina(base, [base, fila5, fila4]).unidad).toBe(fila4)
    const izq = u(9, { fila: 3 })
    const der = u(11, { fila: 3 })
    expect(buscarVecina(base, [base, der, izq]).unidad).toBe(izq)
  })

  it('sin candidatas devuelve null', () => {
    const base = u(10)
    expect(buscarVecina(base, [base, u(11, { bloqueada: true })])).toBeNull()
    expect(buscarVecina(base, [])).toBeNull()
  })

  it('ignora otro tipo y la propia unidad', () => {
    const base = u(10)
    const sombrilla = u(11, { tipo: 'sombrilla', capacidad: 4 })
    expect(buscarVecina(base, [base, sombrilla])).toBeNull()
    const carpa = u(30)
    expect(buscarVecina(base, [base, sombrilla, carpa]).unidad).toBe(carpa)
  })

  describe('nulls como en Postgres', () => {
    it('orden null cuenta como 0 para la distancia', () => {
      const base = u(2)
      const sinOrden = u(50, { orden: null }) // |0 - 2| = 2
      const tres = u(5) // |5 - 2| = 3
      expect(buscarVecina(base, [base, tres, sinOrden]).unidad).toBe(sinOrden)
    })

    it('dos filas null son "la misma fila" (IS DISTINCT FROM), pero contigua es falso', () => {
      const base = u(10, { fila: null })
      const sinFila = u(11, { fila: null })
      const conFila = u(11, { fila: 1 })
      const r = buscarVecina(base, [base, conFila, sinFila])
      expect(r.unidad).toBe(sinFila)
      expect(r.contigua).toBe(false)
    })

    it('fila null va al final del desempate', () => {
      const base = u(10, { fila: 3 })
      const sinFila = u(11, { fila: null })
      const fila9 = u(11, { fila: 9 })
      expect(buscarVecina(base, [base, sinFila, fila9]).unidad).toBe(fila9)
    })

    it('orden null va al final del desempate', () => {
      const base = u(0, { fila: 3, orden: null }) // orden base 0
      const sinOrden = u(1, { fila: 4, orden: null }) // |0-0| = 0
      const cero = u(2, { fila: 4, orden: 0 }) // |0-0| = 0
      expect(buscarVecina(base, [base, sinOrden, cero]).unidad).toBe(cero)
    })
  })
})
