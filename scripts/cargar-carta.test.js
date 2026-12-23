import { describe, expect, it } from 'vitest'
import { leerCarta, parsearCsv } from './cargar-carta.mjs'

const ENCABEZADO = 'categoria,orden_categoria,nombre,descripcion,precio,alcohol,orden'

describe('cargar-carta: CSV', () => {
  it('comillas, comas y comillas escapadas', () => {
    expect(parsearCsv('a,"b, c","d ""e"""\n1,2,3\n')).toEqual([
      ['a', 'b, c', 'd "e"'],
      ['1', '2', '3'],
    ])
  })
  it('lee la carta; el mismo nombre puede ir en dos categorías', () => {
    const csv = `${ENCABEZADO}\nTostados,1,Clásico,"Jamón, queso",7500,no,1\nHamburguesas,2,Clásico,,9000,no,1\nBebidas,3,Cerveza,,"$ 4.000",si,1\n`
    const carta = leerCarta(csv)
    expect([...carta.categorias]).toEqual([
      ['Tostados', 1],
      ['Hamburguesas', 2],
      ['Bebidas', 3],
    ])
    expect(carta.items.map((i) => [i.categoria, i.nombre, i.precio, i.alcohol])).toEqual([
      ['Tostados', 'Clásico', 7500, false],
      ['Hamburguesas', 'Clásico', 9000, false],
      ['Bebidas', 'Cerveza', 4000, true],
    ])
  })
  it('frena con filas EJEMPLO, repetidos, precios inválidos o columnas faltantes', () => {
    expect(() => leerCarta(`${ENCABEZADO}\nCafé,1,EJEMPLO Café,,3500,no,1\n`)).toThrow(/EJEMPLO/)
    expect(() => leerCarta(`${ENCABEZADO}\nCafé,1,Café,,3500,no,1\nCafé,1,café,,3600,no,2\n`)).toThrow(/repetido/)
    expect(() => leerCarta(`${ENCABEZADO}\nCafé,1,Café,,gratis,no,1\n`)).toThrow(/precio/)
    expect(() => leerCarta('categoria,nombre\nCafé,Café\n')).toThrow(/Faltan columnas/)
  })
  it('el CSV del repo es la carta oficial de La Boyita (58 productos, sin filas de ejemplo)', async () => {
    const fs = await import('node:fs')
    const carta = leerCarta(fs.readFileSync('data/carta-laboyita.csv', 'utf8'))
    expect(carta.items).toHaveLength(58)
    expect(carta.items.some((i) => /EJEMPLO/i.test(i.nombre))).toBe(false)
  })
})
