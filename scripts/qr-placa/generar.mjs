// Genera la placa "Mi Prius" (con y sin sello de La Boyita), el troquel, los
// carteles A4/A5 y las previews a 300 dpi en qr-print/.
//
//   node scripts/qr-placa/generar.mjs && node scripts/qr-placa/verificar.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  URL_QR,
  aPdf,
  aSvg,
  abrirNavegador,
  cargarRecursos,
  escenaCartel,
  escenaPlaca,
  escenaTroquel,
  rasterizar,
} from './diseno.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const RAIZ = path.resolve(DIR, '..', '..')
const SALIDA = path.join(RAIZ, 'qr-print')
const SVG_DIR = path.join(SALIDA, 'svg')
const PREVIEW = path.join(SALIDA, 'preview')

// Si La Boyita llegó en SVG, se rasteriza a un PNG alto (≥ 1200 px: muy por
// encima de 300 dpi a 4 mm) para poder incrustarlo en el PDF.
async function prepararLogoBoyita() {
  const svg = path.join(DIR, 'assets', 'laboyita-logo.svg')
  const png = path.join(DIR, 'assets', 'laboyita-logo.png')
  const raster = path.join(DIR, 'assets', '.laboyita-logo.raster.png')
  if (fs.existsSync(png) || !fs.existsSync(svg)) return
  await sharp(svg, { density: 1200 }).resize({ height: 1200 }).png().toFile(raster)
}

async function main() {
  fs.mkdirSync(SVG_DIR, { recursive: true })
  fs.mkdirSync(PREVIEW, { recursive: true })
  await prepararLogoBoyita()
  const rec = cargarRecursos()

  const piezas = [
    { escena: escenaPlaca(rec, { conSello: true }), pdf: 'mi-prius-placa.pdf', preview: 'placa.png' },
    { escena: escenaPlaca(rec, { conSello: false }), pdf: 'mi-prius-placa-sin-sello.pdf', preview: 'placa-sin-sello.png' },
    { escena: escenaTroquel(), pdf: 'troquel.pdf' },
    { escena: escenaCartel(rec, 'A4'), pdf: 'mi-prius-cartel-A4.pdf' },
    { escena: escenaCartel(rec, 'A5'), pdf: 'mi-prius-cartel-A5.pdf', preview: 'cartel-A5.png' },
  ]

  const navegador = await abrirNavegador()
  const resumen = { url: URL_QR, generado: new Date().toISOString(), piezas: [] }
  try {
    for (const { escena, pdf, preview } of piezas) {
      fs.writeFileSync(path.join(SALIDA, pdf), await aPdf(escena, rec))
      const svg = aSvg(escena, rec)
      fs.writeFileSync(path.join(SVG_DIR, `${escena.nombre}.svg`), svg)
      if (preview) fs.writeFileSync(path.join(PREVIEW, preview), await rasterizar(navegador, svg, escena, 300))
      resumen.piezas.push({
        nombre: escena.nombre,
        pdf,
        preview: preview ?? null,
        mm: { pagina: [escena.W, escena.H], trim: escena.trim, bleed: escena.bleed },
        provisoria: !!escena.provisoria,
        avisos: escena.avisos,
        qr: escena.qr ? { version: escena.qr.version, modo: escena.qr.modo, modulos: escena.qr.tamano, moduloMm: escena.qr.modulo, ladoMm: +escena.qr.lado.toFixed(2) } : null,
        dpi: escena.dpi ?? null,
      })
      const estado = escena.provisoria ? '  ⚠ PROVISORIA (NO IMPRIMIR)' : ''
      console.log(`✓ ${pdf}${preview ? ` + preview/${preview}` : ''}${estado}`)
      for (const a of escena.avisos) console.log(`  ⚠ ${a}`)
    }
  } finally {
    await navegador.close()
  }
  fs.writeFileSync(path.join(SALIDA, 'resumen.json'), JSON.stringify(resumen, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
