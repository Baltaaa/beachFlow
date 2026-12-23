// Fotos de la sección Mercado Playa (landing) → public/images/mercado/.
//
//   node scripts/imagenes/mercado.mjs [carpeta-de-originales]   (default: ~/Downloads)
//
// WebP calidad 80, varios anchos para srcset (ancho de render × 2 como
// máximo, sin agrandar nunca el original). Los recortes están pensados para
// cada lugar de la sección (ver MercadoPlaya.jsx). Los JPG originales no se
// copian al repo.
import { mkdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const ORIGEN = process.argv[2] ?? path.join(homedir(), 'Downloads')
const DESTINO = path.resolve('public/images/mercado')
const CALIDAD = 80

// recorte: fracciones del original ya rotado (x, y, ancho, alto).
const FOTOS = [
  {
    // Tarjeta grande: las redes y el cartel de abajo, apaisada.
    origen: 'mercado-redes-frituras.jpg',
    nombre: 'mercado-principal',
    recorte: { x: 0, y: 0.5, w: 1, h: 0.5 },
    anchos: [800, 1400, 2268],
  },
  {
    // Tarjeta Frituras: el cartel "PEDIR AQUÍ · RABAS | CROQUETAS | PAPAS BRAVAS".
    origen: 'mercado-redes-frituras.jpg',
    nombre: 'mercado-frituras',
    recorte: { x: 0.02, y: 0.72, w: 0.6, h: 0.6 * (2268 / 3024) / 1.6 },
    anchos: [480, 800],
  },
  {
    // Tarjeta Bocadillos: "COME Y BEBE…" y "TORTILLAS | ARROCES…".
    origen: 'mercado-redes-tortillas.jpg',
    nombre: 'mercado-bocadillos',
    recorte: { x: 0, y: 1 - (2268 / 1.6) / 3024, w: 1, h: (2268 / 1.6) / 3024 },
    anchos: [480, 800],
  },
  {
    // Tarjeta Grab & Go: la bolsa rayada con el logo.
    origen: 'mercado-bolsa-logo.jpg',
    nombre: 'mercado-grab',
    recorte: { x: 0, y: 0.2, w: 1, h: (1029 / 1.6) / 1367 },
    anchos: [480, 800],
  },
]

async function guardar(img, archivo, opciones = {}) {
  await img.webp({ quality: CALIDAD, effort: 6, ...opciones }).toFile(archivo)
  const { size } = await stat(archivo)
  console.log(`${path.relative(process.cwd(), archivo)}  ${(size / 1024).toFixed(0)} KB`)
}

async function recortada(origen, r) {
  const base = sharp(path.join(ORIGEN, origen)).rotate()
  const { data, info } = await base.toBuffer({ resolveWithObject: true })
  const ancho = info.width
  const alto = info.height
  const region = {
    left: Math.round(r.x * ancho),
    top: Math.round(r.y * alto),
    width: Math.min(Math.round(r.w * ancho), ancho - Math.round(r.x * ancho)),
    height: Math.min(Math.round(r.h * alto), alto - Math.round(r.y * alto)),
  }
  return { buffer: await sharp(data).extract(region).toBuffer(), ancho: region.width }
}

await mkdir(DESTINO, { recursive: true })

for (const f of FOTOS) {
  const { buffer, ancho } = await recortada(f.origen, f.recorte)
  for (const w of f.anchos) {
    const final = Math.min(w, ancho)
    await guardar(sharp(buffer).resize({ width: final }), path.join(DESTINO, `${f.nombre}-${final}.webp`))
  }
}

// Pulpo: la ilustración de su gráfica, pasada a una sola tinta bordó con
// transparencia (lo oscuro queda, el papel celeste desaparece). Se usa como
// decoración de fondo, a muy baja opacidad.
{
  const { buffer } = await recortada('mercado-pulpo.jpg', { x: 0, y: 0, w: 0.56, h: 1 })
  const ancho = 560
  const alfa = await sharp(buffer)
    .resize({ width: ancho })
    .grayscale()
    .negate()
    // Papel (gris claro → alfa bajo) a 0; la tinta negra a opaco.
    .linear(2.6, -255 * 1.2)
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const tinta = sharp({ create: { width: alfa.info.width, height: alfa.info.height, channels: 3, background: '#620B1E' } })
  await guardar(tinta.joinChannel(alfa.data, { raw: { width: alfa.info.width, height: alfa.info.height, channels: 1 } }), path.join(DESTINO, 'mercado-pulpo.webp'), { quality: 60, alphaQuality: 60 })
}
