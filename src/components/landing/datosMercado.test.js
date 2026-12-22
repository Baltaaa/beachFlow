import { describe, expect, it } from 'vitest'
import { FUDO_CARTA, MOSTRAR_FIRMA_SOCIOS, destinoCarta } from './datosMercado'

// Contraste WCAG 2.1 (con alfa compuesto sobre el fondo).
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mezclar = (frente, fondo, alfa) => frente.map((c, i) => Math.round(c * alfa + fondo[i] * (1 - alfa)))
const lum = ([r, g, b]) =>
  [r, g, b]
    .map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
const CELESTE = rgb('#A9D8EA')
const BORDO = rgb('#620B1E')
const BORDO_700 = rgb('#4A0816')
const BLANCO = rgb('#FFFFFF')

describe('Mercado Playa: contraste AA (≥ 4,5:1 en texto chico)', () => {
  const casos = [
    ['bordó sobre celeste (títulos, antetítulo, texto de la tarjeta grande)', BORDO, CELESTE],
    ['bordó al 85 % sobre celeste (firma)', mezclar(BORDO, CELESTE, 0.85), CELESTE],
    ['bordó sobre celeste al 95 % sobre la foto blanca (peor caso del degradé)', BORDO, mezclar(CELESTE, BLANCO, 0.95)],
    ['blanco sobre bordó (botón principal, píldoras)', BLANCO, BORDO],
    ['blanco sobre bordó-700 (hover)', BLANCO, BORDO_700],
    ['bordó sobre blanco (tarjetas)', BORDO, BLANCO],
    ['bordó al 85 % sobre blanco (antetítulos de tarjetas)', mezclar(BORDO, BLANCO, 0.85), BLANCO],
    ['bordó al 90 % sobre blanco (texto de tarjetas)', mezclar(BORDO, BLANCO, 0.9), BLANCO],
  ]
  for (const [nombre, texto, fondo] of casos) {
    it(nombre, () => {
      expect(contraste(texto, fondo)).toBeGreaterThanOrEqual(4.5)
    })
  }
})

describe('Mercado Playa: "Ver la carta"', () => {
  const base = { id: 'mercadoplaya', nombre: 'Mercado Playa', activo: false, whatsapp: null, abre: null, cierra: null }
  it('inactivo (o sin datos): la carta de Fu.do', () => {
    expect(destinoCarta([base])).toEqual({ interno: false, a: FUDO_CARTA })
    expect(destinoCarta(null)).toEqual({ interno: false, a: FUDO_CARTA })
  })
  it('activo pero sin WhatsApp: todavía no toma pedidos → Fu.do', () => {
    expect(destinoCarta([{ ...base, activo: true }]).interno).toBe(false)
  })
  it('activo y con WhatsApp: el pedido desde Mi Prius', () => {
    expect(destinoCarta([{ ...base, activo: true, whatsapp: '5492230000000' }])).toEqual({ interno: true, a: '/mi-prius/pedir/mercadoplaya' })
  })
  it('la firma de socios sigue oculta', () => {
    expect(MOSTRAR_FIRMA_SOCIOS).toBe(false)
  })
})
