import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEMORA_MS, ESCENARIOS, escenariosPara, estadoInterno, iniciarPago, resolverPago } from './simulador'
import * as mercadoPago from './mercadoPago'
import { implementacion, leerModo, MODO_PAGO_ONLINE, pagoOnlineSimulado } from './proveedorPagos'

const base = { monto: 112000, concepto: 'Reserva Carpa 2 + Carpa 3', referencia: 'SIMULACION', medio: 'credit_card', cuotas: 1 }

describe('simulador: cada escenario de las tarjetas de prueba de Mercado Pago', () => {
  const esperado = {
    APRO: ['approved', 'accredited', 'aprobado'],
    CONT: ['in_process', 'pending_contingency', 'pendiente'],
    OTHE: ['rejected', 'cc_rejected_other_reason', 'rechazado'],
    FUND: ['rejected', 'cc_rejected_insufficient_amount', 'rechazado'],
    SECU: ['rejected', 'cc_rejected_bad_filled_security_code', 'rechazado'],
    CALL: ['rejected', 'cc_rejected_call_for_authorize', 'rechazado'],
  }
  for (const [codigo, [estado, detalle, interno]] of Object.entries(esperado)) {
    it(`${codigo} → ${estado} / ${detalle} → ${interno}`, () => {
      const r = resolverPago({ ...base, escenario: codigo })
      expect(r.estado).toBe(estado)
      expect(r.detalle).toBe(detalle)
      expect(r.id).toMatch(/^SIM-/)
      expect(estadoInterno(r)).toBe(interno)
    })
  }

  it('la tabla tiene exactamente los 6 escenarios', () => {
    expect(Object.keys(ESCENARIOS)).toEqual(['APRO', 'CONT', 'OTHE', 'FUND', 'SECU', 'CALL'])
  })
})

describe('simulador: medios y validaciones', () => {
  it('dinero en cuenta solo ofrece aprobado y rechazado general', () => {
    expect(escenariosPara('account_money')).toEqual(['APRO', 'OTHE'])
    expect(escenariosPara('debit_card')).toHaveLength(6)
    expect(escenariosPara('otro')).toEqual([])
    expect(() => resolverPago({ ...base, medio: 'account_money', escenario: 'FUND' })).toThrow('datos_invalidos')
  })

  it('sin monto, sin escenario o con cuotas que no existen: datos_invalidos', () => {
    expect(() => resolverPago({ ...base, monto: 0, escenario: 'APRO' })).toThrow('datos_invalidos')
    expect(() => resolverPago({ ...base, escenario: undefined })).toThrow('datos_invalidos')
    expect(() => resolverPago({ ...base, cuotas: 12, escenario: 'APRO' })).toThrow('datos_invalidos')
  })

  it('pending también es pendiente; cualquier otro estado, rechazado', () => {
    expect(estadoInterno({ estado: 'pending' })).toBe('pendiente')
    expect(estadoInterno({ estado: 'cancelled' })).toBe('rechazado')
    expect(estadoInterno(null)).toBe('rechazado')
  })

  it('ids distintos con prefijo SIM-', () => {
    const a = resolverPago({ ...base, escenario: 'APRO' })
    const b = resolverPago({ ...base, escenario: 'APRO' })
    expect(a.id).not.toBe(b.id)
  })
})

describe('simulador: retardo de 2 s', () => {
  afterEach(() => vi.useRealTimers())

  it('resuelve recién a los 2 s', async () => {
    vi.useFakeTimers()
    let listo = null
    iniciarPago({ ...base, escenario: 'APRO' }).then((r) => (listo = r))
    await vi.advanceTimersByTimeAsync(DEMORA_MS - 1)
    expect(listo).toBeNull()
    await vi.advanceTimersByTimeAsync(1)
    expect(listo.estado).toBe('approved')
  })

  it('con datos inválidos rechaza enseguida', async () => {
    await expect(iniciarPago({ ...base, escenario: 'NADA' })).rejects.toThrow('datos_invalidos')
  })
})

describe('proveedorPagos', () => {
  it('sin la variable el modo es off', () => {
    expect(leerModo(undefined)).toBe('off')
    expect(leerModo('')).toBe('off')
    expect(leerModo('cualquiera')).toBe('off')
    expect(leerModo(' Simulado ')).toBe('simulado')
    expect(leerModo('mercadopago')).toBe('mercadopago')
    // En los tests unitarios no está cargada.
    expect(MODO_PAGO_ONLINE).toBe('off')
    expect(pagoOnlineSimulado).toBe(false)
  })

  it('elige la implementación por modo', () => {
    expect(implementacion('off')).toBeNull()
    expect(implementacion('simulado').iniciarPago).toBe(iniciarPago)
    expect(implementacion('mercadopago')).toBe(mercadoPago)
  })

  it('mercadoPago.js es solo el esqueleto: no_implementado', async () => {
    await expect(mercadoPago.iniciarPago(base)).rejects.toThrow('no_implementado')
    expect(() => mercadoPago.estadoInterno({})).toThrow('no_implementado')
  })
})
