// Verifica lo que generó generar.mjs. Sale con código 1 si algo falla.
//  - Rasteriza el MISMO SVG de cada pieza (placa a 600 dpi, carteles a 300)
//    y decodifica el QR con jsQR: texto === URL esperada. Repite con la
//    imagen reducida al 25 % (lectura a distancia).
//  - QR nivel Q, ≥ 50 mm, negro #000000 sobre blanco, un solo path vectorial.
//  - PDF: 1 página, TrimBox 90×130, BleedBox 96×136, fuentes incrustadas.
//  - Zonas libres de 11 mm arriba y abajo: el raster ahí es solo fondo.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { PDFDocument } from 'pdf-lib'
import { COLOR, NIVEL_QR, PLACA, URL_QR, abrirNavegador, rasterizar } from './diseno.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const SALIDA = path.resolve(DIR, '..', '..', 'qr-print')
const MM_POR_PT = 25.4 / 72
const fallas = []
const ok = (cond, msg) => {
  if (!cond) fallas.push(msg)
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}

async function decodificar(png, factor = 1) {
  let img = sharp(png)
  if (factor !== 1) {
    const { width } = await sharp(png).metadata()
    img = img.resize({ width: Math.round(width * factor) })
  }
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const res = jsQR(new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), info.width, info.height)
  return { res, info }
}

async function zonaLibre(png, escena, dpi) {
  const pxmm = dpi / 25.4
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const fondo = parseInt(COLOR.fondo.slice(1), 16)
  const ref = [(fondo >> 16) & 255, (fondo >> 8) & 255, fondo & 255]
  const margen = 0.3 // mm, por el antialias de los bordes del corte
  const zonas = [
    [escena.trim.y, escena.trim.y + PLACA.zonaLibre],
    [escena.trim.y + escena.trim.h - PLACA.zonaLibre, escena.trim.y + escena.trim.h],
  ]
  let peor = 0
  for (const [y0, y1] of zonas) {
    for (let y = Math.ceil((y0 + margen) * pxmm); y < Math.floor((y1 - margen) * pxmm); y++) {
      for (let x = Math.ceil((escena.trim.x + margen) * pxmm); x < Math.floor((escena.trim.x + escena.trim.w - margen) * pxmm); x++) {
        const i = (y * info.width + x) * 4
        peor = Math.max(peor, Math.abs(data[i] - ref[0]), Math.abs(data[i + 1] - ref[1]), Math.abs(data[i + 2] - ref[2]))
      }
    }
  }
  return peor
}

async function verificarPdf(archivo, { esPlaca }) {
  const bytes = fs.readFileSync(path.join(SALIDA, archivo))
  const doc = await PDFDocument.load(bytes)
  ok(doc.getPageCount() === 1, `${archivo}: 1 página`)
  const p = doc.getPage(0)
  const mm = (b) => [b.width, b.height].map((v) => +(v * MM_POR_PT).toFixed(2))
  const { width, height } = p.getSize()
  const pag = [width, height].map((v) => +(v * MM_POR_PT).toFixed(2))
  if (esPlaca) {
    ok(pag[0] === 116 && pag[1] === 156, `${archivo}: página ${pag.join(' × ')} mm (116 × 156)`)
    ok(mm(p.getTrimBox()).join() === '90,130', `${archivo}: TrimBox ${mm(p.getTrimBox()).join(' × ')} mm`)
    ok(mm(p.getBleedBox()).join() === '96,136', `${archivo}: BleedBox ${mm(p.getBleedBox()).join(' × ')} mm`)
  } else {
    console.log(`  · ${archivo}: página ${pag.join(' × ')} mm`)
  }
  const texto = bytes.toString('latin1')
  const fuentes = (texto.match(/\/FontFile2/g) || []).length
  const tipo3 = /\/Subtype\s*\/Type3/.test(texto)
  return { fuentes, tipo3 }
}

async function main() {
  const resumen = JSON.parse(fs.readFileSync(path.join(SALIDA, 'resumen.json'), 'utf8'))
  const navegador = await abrirNavegador()
  const filas = []
  try {
    for (const pieza of resumen.piezas) {
      if (pieza.nombre === 'troquel') continue
      console.log(`\n${pieza.nombre}  (${pieza.pdf})`)
      const svg = fs.readFileSync(path.join(SALIDA, 'svg', `${pieza.nombre}.svg`), 'utf8')
      const esPlaca = pieza.nombre.startsWith('placa')
      const escena = { W: pieza.mm.pagina[0], H: pieza.mm.pagina[1], trim: pieza.mm.trim }
      const dpi = esPlaca ? 600 : 300

      // QR en el SVG: un solo path, negro puro, sobre el cuadro blanco.
      const pathsQR = svg.match(/<path [^>]*data-qr="1"[^>]*>/g) || []
      ok(pathsQR.length === 1 && pathsQR[0].includes('fill="#000000"'), 'QR: un solo path vectorial, #000000')
      ok(svg.includes('fill="#FFFFFF"'), 'QR: sobre blanco puro #FFFFFF')
      ok(pieza.qr.ladoMm >= 50, `QR: ${pieza.qr.ladoMm} mm de lado (≥ 50)`)
      ok(NIVEL_QR === 'Q', `QR: corrección de errores ${NIVEL_QR}, modo ${pieza.qr.modo}, versión ${pieza.qr.version} (${pieza.qr.modulos}×${pieza.qr.modulos})`)

      const png = await rasterizar(navegador, svg, escena, dpi)
      const a = await decodificar(png)
      ok(a.res?.data === URL_QR, `decodifica a ${dpi} dpi: "${a.res?.data ?? '— nada —'}"`)
      let moduloMedido = null
      if (a.res) {
        const { topLeftFinderPattern: tl, topRightFinderPattern: tr } = a.res.location
        moduloMedido = ((Math.hypot(tr.x - tl.x, tr.y - tl.y) / (pieza.qr.modulos - 7)) / dpi) * 25.4
        ok(a.res.version === pieza.qr.version, `jsQR lee versión ${a.res.version}; módulo medido ${moduloMedido.toFixed(2)} mm (diseño ${pieza.qr.moduloMm} mm)`)
      }
      const b = await decodificar(png, 0.25)
      ok(b.res?.data === URL_QR, `decodifica al 25 % (${b.info.width}×${b.info.height} px ≈ ${dpi / 4} dpi): "${b.res?.data ?? '— nada —'}"`)

      if (esPlaca) {
        const peor = await zonaLibre(png, escena, dpi)
        ok(peor <= 2, `zonas libres de ${PLACA.zonaLibre} mm arriba y abajo: solo fondo (desvío máx. ${peor})`)
      }
      const f = await verificarPdf(pieza.pdf, { esPlaca })
      ok(f.fuentes >= 2 && !f.tipo3, `${pieza.pdf}: ${f.fuentes} fuentes TrueType incrustadas (subconjunto)`)
      if (pieza.provisoria) console.log('  ⚠ PROVISORIA: falta el logo de La Boyita — NO IMPRIMIR esta versión')
      filas.push({ pieza: pieza.nombre, version: pieza.qr.version, moduloMm: pieza.qr.moduloMm, ladoMm: pieza.qr.ladoMm, medido: moduloMedido?.toFixed(2), dpi: pieza.dpi, provisoria: pieza.provisoria })
    }
    console.log('\ntroquel.pdf')
    await verificarPdf('troquel.pdf', { esPlaca: true })
  } finally {
    await navegador.close()
  }

  console.log('\nResumen')
  for (const f of filas) {
    const dpis = Object.entries(f.dpi ?? {}).map(([k, v]) => `${k} ${v} dpi`).join(', ')
    console.log(`  ${f.pieza.padEnd(16)} QR v${f.version} · módulo ${f.moduloMm} mm · lado ${f.ladoMm} mm · logos: ${dpis}${f.provisoria ? ' · ⚠ PROVISORIA' : ''}`)
  }
  if (fallas.length) {
    console.log(`\n✗ ${fallas.length} verificación(es) fallaron`)
    process.exit(1)
  }
  console.log(`\n✓ Todo OK — URL ${URL_QR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
