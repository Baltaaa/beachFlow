import { describe, expect, it } from 'vitest'
import { elegirPorMi } from './elegirPorMi'

const u = (numero, extra = {}) => ({
  unidad_id: `id-${extra.tipo ?? 'carpa'}-${numero}-${extra.fila ?? 1}`,
  numero,
  tipo: 'carpa',
  fila: 1,
  orden: numero,
  capacidad: 6,
  bloqueada: false,
  ...extra,
})

describe('elegirPorMi', () => {
  it('1 unidad: la primera libre del tipo en el orden del plano', () => {
    const lista = [u(5, { fila: 2 }), u(3, { bloqueada: true }), u(4), u(1, { tipo: 'sombrilla', capacidad: 4 })]
    const r = elegirPorMi({ unidades: lista, tipo: 'carpa', personas: 4, maxUnidades: 2 })
    expect(r.principal.numero).toBe(4)
    expect(r.sugerida).toBeNull()
  })

  it('nulls al final: fila y orden', () => {
    const lista = [u(1, { fila: null }), u(2, { orden: null }), u(3)]
    expect(elegirPorMi({ unidades: lista, tipo: 'carpa', personas: 1, maxUnidades: 2 }).principal.numero).toBe(3)
  })

  it('2 unidades: la segunda es la vecina', () => {
    const lista = [u(10), u(12), u(11, { bloqueada: true }), u(9, { fila: 2 })]
    const r = elegirPorMi({ unidades: lista, tipo: 'carpa', personas: 8, maxUnidades: 2 })
    expect(r.principal.numero).toBe(10)
    expect(r.sugerida.numero).toBe(12)
  })

  it('2 unidades sin par: sin_vecina', () => {
    const r = elegirPorMi({ unidades: [u(10), u(11, { bloqueada: true })], tipo: 'carpa', personas: 8, maxUnidades: 2 })
    expect(r.error).toBe('sin_vecina')
  })

  it('sin lugares del tipo: sin_lugar', () => {
    const r = elegirPorMi({ unidades: [u(10, { bloqueada: true }), u(1, { tipo: 'sombrilla' })], tipo: 'carpa', personas: 2, maxUnidades: 2 })
    expect(r.error).toBe('sin_lugar')
  })

  it('más unidades que el máximo: grupo_grande', () => {
    const r = elegirPorMi({ unidades: [u(10), u(11), u(12)], tipo: 'carpa', personas: 13, maxUnidades: 2 })
    expect(r.error).toBe('grupo_grande')
  })
})
