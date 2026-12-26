import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { MARCA_LOCAL, temaLocal } from './marcaLocal'

describe('marcaLocal', () => {
  it('la base manda; lo que falta sale del respaldo del front', () => {
    const boyita = temaLocal({ id: 'laboyita', tema: { fondo: '#FBEFE2', tinta: '#114542', logo: '/brand/laboyita/logo.svg', nota_carta: 'Productos sin TACC: consultar.' } })
    expect(boyita).toMatchObject({ fondo: '#FBEFE2', tinta: '#114542', mono: true, nota_carta: 'Productos sin TACC: consultar.' })
    // Mercado Playa tiene tema = {} en la base.
    expect(temaLocal({ id: 'mercadoplaya', tema: {} })).toMatchObject({ fondo: '#A9D8EA', tinta: '#620B1E', logo: '/brand/mercadoplaya/logo-mono.svg', mono: true })
    expect(temaLocal(null, 'mercadoplaya').logo).toBe('/brand/mercadoplaya/logo-mono.svg')
  })

  it('un logo distinto cargado en la base se muestra como imagen común (sin máscara)', () => {
    expect(temaLocal({ id: 'laboyita', tema: { logo: '/brand/laboyita/otro.png' } })).toMatchObject({ logo: '/brand/laboyita/otro.png', mono: false, proporcion: 0 })
    expect(temaLocal({ id: 'nuevo', tema: {} })).toMatchObject({ logo: null, mono: false })
  })

  it('la proporción de cada logo coincide con el viewBox de su archivo', () => {
    for (const marca of Object.values(MARCA_LOCAL)) {
      const svg = readFileSync(`public${marca.logo}`, 'utf8')
      const [, , ancho, alto] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number)
      expect(marca.proporcion).toBeCloseTo(ancho / alto, 3)
      expect(svg).toContain('currentColor')
    }
  })
})
