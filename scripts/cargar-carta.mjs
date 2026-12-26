#!/usr/bin/env node
// Carga la carta de un local desde un CSV (priusApp: menu_categorias y
// menu_items). Se corre a mano, en la máquina de quien administra la carta.
//
//   node scripts/cargar-carta.mjs data/carta-laboyita.csv laboyita            ← muestra qué haría
//   node scripts/cargar-carta.mjs data/carta-laboyita.csv laboyita --aplicar  ← escribe en la base
//
// CSV: categoria,orden_categoria,nombre,descripcion,precio,alcohol,orden
//   - alcohol: si/no (también true/false, 1/0).
//   - Clave de cada producto: (local, categoría, nombre). El mismo nombre
//     puede repetirse en dos categorías ("Clásico" en Tostados y en
//     Hamburguesas). Cambiar el nombre = producto nuevo (el viejo queda sin stock).
//   - Lo que ya está en la base y no figura en el CSV queda disponible=false
//     (no se borra: los pedidos viejos lo referencian).
//   - Las filas con "EJEMPLO" frenan la carga: hay que reemplazarlas.
//
// Credenciales (NUNCA en el front ni en el repo): SUPABASE_SERVICE_ROLE_KEY
// en el entorno o en .env.local (ignorado por git). La URL sale de
// VITE_SUPABASE_URL (.env) o de SUPABASE_URL.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const COLUMNAS = ['categoria', 'orden_categoria', 'nombre', 'descripcion', 'precio', 'alcohol', 'orden']

function leerEnvArchivo(nombre) {
  const archivo = path.join(RAIZ, nombre)
  if (!fs.existsSync(archivo)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(archivo, 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')]
      }),
  )
}

/** CSV con comillas (RFC 4180): campos con comas, comillas dobles escapadas y saltos de línea. */
export function parsearCsv(texto) {
  const filas = []
  let fila = []
  let campo = ''
  let enComillas = false
  const t = texto.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (enComillas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') enComillas = false
      else campo += c
    } else if (c === '"') enComillas = true
    else if (c === ',') {
      fila.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      fila.push(campo)
      filas.push(fila)
      fila = []
      campo = ''
    } else campo += c
  }
  if (campo !== '' || fila.length) {
    fila.push(campo)
    filas.push(fila)
  }
  return filas.filter((f) => f.some((v) => v.trim() !== ''))
}

function booleano(valor, linea) {
  const v = valor.trim().toLowerCase()
  if (['si', 'sí', 'true', '1', 'x'].includes(v)) return true
  if (['no', 'false', '0', ''].includes(v)) return false
  throw new Error(`Línea ${linea}: "alcohol" tiene que ser si/no (vino "${valor}").`)
}

function entero(valor, campo, linea) {
  if (valor.trim() === '') return 0
  if (!/^-?\d+$/.test(valor.trim())) throw new Error(`Línea ${linea}: "${campo}" tiene que ser un número entero (vino "${valor}").`)
  return Number(valor.trim())
}

/** Valida el CSV y devuelve { categorias: Map(nombre → orden), items: [...] }. */
export function leerCarta(texto) {
  const [encabezado, ...filas] = parsearCsv(texto)
  const cols = (encabezado ?? []).map((c) => c.trim().toLowerCase())
  const faltan = COLUMNAS.filter((c) => !cols.includes(c))
  if (faltan.length) throw new Error(`Faltan columnas en el CSV: ${faltan.join(', ')}.`)
  const idx = Object.fromEntries(COLUMNAS.map((c) => [c, cols.indexOf(c)]))
  const categorias = new Map()
  const items = []
  const vistos = new Set()
  filas.forEach((f, n) => {
    const linea = n + 2
    const v = (c) => (f[idx[c]] ?? '').trim()
    if (f.some((celda) => /EJEMPLO/i.test(celda))) {
      throw new Error(`Línea ${linea}: es una fila de EJEMPLO. Reemplazá las filas de ejemplo por la carta real antes de cargar.`)
    }
    const categoria = v('categoria')
    const nombre = v('nombre')
    if (!categoria || !nombre) throw new Error(`Línea ${linea}: "categoria" y "nombre" son obligatorios.`)
    const precioTxt = v('precio').replace(/\$|\s/g, '').replace(/\./g, '').replace(',', '.')
    const precio = Number(precioTxt)
    if (!precioTxt || !Number.isFinite(precio) || precio < 0) throw new Error(`Línea ${linea}: precio inválido ("${v('precio')}").`)
    const clave = `${categoria.toLowerCase()}|${nombre.toLowerCase()}`
    if (vistos.has(clave)) throw new Error(`Línea ${linea}: "${nombre}" está repetido en "${categoria}".`)
    vistos.add(clave)
    const ordenCat = entero(v('orden_categoria'), 'orden_categoria', linea)
    if (!categorias.has(categoria)) categorias.set(categoria, ordenCat)
    items.push({
      categoria,
      nombre,
      descripcion: v('descripcion') || null,
      precio,
      alcohol: booleano(v('alcohol'), linea),
      orden: entero(v('orden'), 'orden', linea),
    })
  })
  if (items.length === 0) throw new Error('El CSV no tiene productos.')
  return { categorias, items }
}

async function main() {
  const args = process.argv.slice(2)
  const aplicar = args.includes('--aplicar')
  const [archivo, localId] = args.filter((a) => !a.startsWith('--'))
  if (!archivo || !localId) {
    console.error('Uso: node scripts/cargar-carta.mjs <archivo.csv> <local_id> [--aplicar]')
    process.exit(1)
  }
  const carta = leerCarta(fs.readFileSync(path.resolve(archivo), 'utf8'))
  const env = { ...leerEnvArchivo('.env'), ...leerEnvArchivo('.env.local'), ...process.env }
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const clave = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !clave) {
    console.error('Falta SUPABASE_SERVICE_ROLE_KEY (en el entorno o en .env.local) o la URL de Supabase.')
    process.exit(1)
  }
  const sb = createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } })

  const { data: local, error: errLocal } = await sb.from('locales').select('id,nombre').eq('id', localId).maybeSingle()
  if (errLocal) throw errLocal
  if (!local) throw new Error(`No existe el local "${localId}".`)
  const [{ data: catsBase, error: e1 }, { data: itemsBase, error: e2 }] = await Promise.all([
    sb.from('menu_categorias').select('id,nombre,orden,activa').eq('local_id', localId),
    sb.from('menu_items').select('id,categoria_id,nombre,precio,disponible').eq('local_id', localId),
  ])
  if (e1 || e2) throw e1 || e2

  const catPorNombre = new Map(catsBase.map((c) => [c.nombre, c]))
  const nuevasCats = [...carta.categorias.keys()].filter((n) => !catPorNombre.has(n))
  const itemsCsv = new Set(carta.items.map((i) => `${i.categoria}|${i.nombre}`))
  const nombreCat = new Map(catsBase.map((c) => [c.id, c.nombre]))
  const sinStock = itemsBase.filter((i) => i.disponible && !itemsCsv.has(`${nombreCat.get(i.categoria_id)}|${i.nombre}`))

  console.log(`Local: ${local.nombre} (${local.id})`)
  console.log(`  Categorías en el CSV: ${carta.categorias.size} (nuevas: ${nuevasCats.length ? nuevasCats.join(', ') : 'ninguna'})`)
  console.log(`  Productos en el CSV: ${carta.items.length}`)
  console.log(`  Quedan sin stock (no están en el CSV): ${sinStock.length ? sinStock.map((i) => i.nombre).join(', ') : 'ninguno'}`)
  if (!aplicar) {
    console.log('\nNo se escribió nada. Para cargar: agregá --aplicar.')
    return
  }

  const { data: cats, error: e3 } = await sb
    .from('menu_categorias')
    .upsert(
      [...carta.categorias].map(([nombre, orden]) => ({ local_id: localId, nombre, orden, activa: true })),
      { onConflict: 'local_id,nombre' },
    )
    .select('id,nombre')
  if (e3) throw e3
  const idCat = new Map(cats.map((c) => [c.nombre, c.id]))

  const { error: e4 } = await sb.from('menu_items').upsert(
    carta.items.map((i) => ({
      local_id: localId,
      categoria_id: idCat.get(i.categoria),
      nombre: i.nombre,
      descripcion: i.descripcion,
      precio: i.precio,
      alcohol: i.alcohol,
      orden: i.orden,
      disponible: true,
    })),
    { onConflict: 'local_id,categoria_id,nombre' },
  )
  if (e4) throw e4

  if (sinStock.length) {
    const { error: e5 } = await sb.from('menu_items').update({ disponible: false }).in('id', sinStock.map((i) => i.id))
    if (e5) throw e5
  }
  console.log('\n✓ Carta cargada.')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`✗ ${err.message ?? err}`)
    process.exit(1)
  })
}
