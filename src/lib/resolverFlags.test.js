import { describe, expect, it } from 'vitest'
import { resolverFlags } from './resolverFlags'

describe('resolverFlags', () => {
  it('local y CI (sin CF_PAGES_BRANCH): reservas on, pago off — como siempre', () => {
    expect(resolverFlags({})).toEqual({ reservas: 'on', pago: 'off' })
    expect(resolverFlags({ rama: '' })).toEqual({ reservas: 'on', pago: 'off' })
  })

  it('Cloudflare, rama main (producción): reservas off y pago off', () => {
    expect(resolverFlags({ rama: 'main' })).toEqual({ reservas: 'off', pago: 'off' })
  })

  it('Cloudflare, cualquier otra rama (preview): reservas on y el simulador prendido', () => {
    expect(resolverFlags({ rama: 'fase4b-reservas' })).toEqual({ reservas: 'on', pago: 'simulado' })
    expect(resolverFlags({ rama: 'reservar-shell-y-produccion' })).toEqual({ reservas: 'on', pago: 'simulado' })
  })

  it('la variable cargada a mano gana', () => {
    expect(resolverFlags({ rama: 'main', reservasManual: 'on' })).toEqual({ reservas: 'on', pago: 'off' })
    expect(resolverFlags({ rama: 'main', reservasManual: 'on', pagoManual: 'simulado' })).toEqual({ reservas: 'on', pago: 'simulado' })
    expect(resolverFlags({ rama: 'fase4b-reservas', pagoManual: 'off' })).toEqual({ reservas: 'on', pago: 'off' })
    expect(resolverFlags({ rama: 'fase4b-reservas', reservasManual: 'off' })).toEqual({ reservas: 'off', pago: 'off' })
    expect(resolverFlags({ pagoManual: 'simulado' })).toEqual({ reservas: 'on', pago: 'simulado' })
    expect(resolverFlags({ reservasManual: ' OFF ' })).toEqual({ reservas: 'off', pago: 'off' })
  })

  it('con las reservas apagadas el simulador queda apagado aunque se cargue', () => {
    expect(resolverFlags({ reservasManual: 'off', pagoManual: 'simulado' })).toEqual({ reservas: 'off', pago: 'off' })
    expect(resolverFlags({ rama: 'main', pagoManual: 'simulado' })).toEqual({ reservas: 'off', pago: 'off' })
  })

  it('un valor inválido de VITE_RESERVAS_ONLINE cae al de la rama', () => {
    expect(resolverFlags({ rama: 'main', reservasManual: 'quizas' })).toEqual({ reservas: 'off', pago: 'off' })
    expect(resolverFlags({ reservasManual: 'quizas' })).toEqual({ reservas: 'on', pago: 'off' })
  })
})
