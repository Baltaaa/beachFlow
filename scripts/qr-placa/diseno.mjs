// Diseño único de la placa "Mi Prius" y de los carteles.
//
// Todo se describe UNA vez como una "escena" en milímetros (origen arriba a
// la izquierda de la página) y se dibuja con dos renderers que leen la misma
// escena: aPdf() (pdf-lib, para imprenta) y aSvg() (para las previews y para
// verificar.mjs, que rasteriza ese SVG y decodifica el QR). El QR es un solo
// path vectorial que comparten los dos.
//
// Marca: rebranding 12/2026 (Space Grotesk + DM Sans, gold-500 / gold-text
// sobre ink-950). Medidas de la placa: ver PLACA más abajo.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'
import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb, degrees, pushGraphicsState, popGraphicsState, setCharacterSpacing } from 'pdf-lib'

const DIR = path.dirname(fileURLToPath(import.meta.url))

// ── Constantes ────────────────────────────────────────────────────────────
export const URL_BASE = 'HTTPS://PRIUSPLAYAGRANDE.COM.AR'
// En mayúsculas para que el QR use el modo alfanumérico (más chico).
export const URL_QR = `${URL_BASE}/Q`
export const URL_VISIBLE = 'priusplayagrande.com.ar/q'
export const NIVEL_QR = 'Q'

export const COLOR = {
  fondo: '#0B1116', // ink-950: base oscura del sistema (hero, footer)
  gold: '#F7C943', // gold-500: elementos
  goldText: '#F4C83F', // gold-text: texto dorado sobre oscuro
  blanco: '#FFFFFF',
  negroQR: '#000000',
  crema: '#FBEFE2', // La Boyita
  verdeBoyita: '#114542',
  rojo: '#E0201B',
  marcas: '#000000',
  troquel: '#EC008C', // línea de corte, en "magenta" como se acostumbra
}

const MM_POR_PT = 25.4 / 72
const PT_POR_MM = 72 / 25.4

// ── Recursos ──────────────────────────────────────────────────────────────
const FUENTES = {
  titulo: 'SpaceGrotesk-Bold.ttf',
  texto: 'DMSans-Regular.ttf',
  textoSemi: 'DMSans-SemiBold.ttf',
}

export function cargarRecursos() {
  const fuentes = {}
  for (const [clave, archivo] of Object.entries(FUENTES)) {
    const bytes = fs.readFileSync(path.join(DIR, 'fonts', archivo))
    fuentes[clave] = { archivo, bytes, fk: fontkit.create(bytes) }
  }
  const logoPrius = leerPng(path.join(DIR, 'assets', 'prius-logo.png'))
  const logoBoyita = buscarLogoBoyita()
  return { fuentes, logoPrius, logoBoyita }
}

function leerPng(ruta) {
  if (!fs.existsSync(ruta)) return null
  const bytes = fs.readFileSync(ruta)
  // Ancho y alto del IHDR (bytes 16–23).
  return { ruta, bytes, ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) }
}

/** laboyita-logo.png, o .svg rasterizado a PNG por generar.mjs (ver allí). */
function buscarLogoBoyita() {
  const png = path.join(DIR, 'assets', 'laboyita-logo.png')
  const pngDeSvg = path.join(DIR, 'assets', '.laboyita-logo.raster.png')
  if (fs.existsSync(png)) return leerPng(png)
  if (fs.existsSync(path.join(DIR, 'assets', 'laboyita-logo.svg')) && fs.existsSync(pngDeSvg)) return leerPng(pngDeSvg)
  return null
}

/** dpi efectivos de una imagen al tamaño impreso. */
export function dpiEfectivos(img, altoMm) {
  return Math.round(img.alto / (altoMm / 25.4))
}

// ── Medición de texto (la misma para PDF y SVG: avances sin kerning) ─────
export function anchoTexto(fuente, texto, tamPt, trackingEm = 0) {
  const run = fuente.fk.layout(texto)
  const avance = run.glyphs.reduce((s, g) => s + g.advanceWidth, 0) / fuente.fk.unitsPerEm
  const n = [...texto].length
  return (avance * tamPt + trackingEm * tamPt * Math.max(0, n - 1)) * MM_POR_PT
}

// ── QR como un único path (unión de módulos por filas) ────────────────────
export function crearQR(texto = URL_QR) {
  const qr = QRCode.create(texto, { errorCorrectionLevel: NIVEL_QR })
  const modo = qr.segments.map((s) => s.mode.id).join('+')
  return { version: qr.version, tamano: qr.modules.size, datos: qr.modules.data, modo }
}

/** d del path en mm absolutos: un rectángulo por cada tramo horizontal oscuro. */
export function pathQR(qr, x0, y0, modulo) {
  const r = (v) => +v.toFixed(4)
  let d = ''
  for (let fila = 0; fila < qr.tamano; fila++) {
    let col = 0
    while (col < qr.tamano) {
      if (!qr.datos[fila * qr.tamano + col]) {
        col++
        continue
      }
      const inicio = col
      while (col < qr.tamano && qr.datos[fila * qr.tamano + col]) col++
      const x = r(x0 + inicio * modulo)
      const y = r(y0 + fila * modulo)
      const w = r((col - inicio) * modulo)
      d += `M${x} ${y}h${w}v${r(modulo)}h${-w}z`
    }
  }
  return d
}

/** Rectángulo redondeado como path (béziers: sin arcos, igual en PDF y SVG). */
export function pathRectRedondeado(x, y, w, h, rad) {
  const k = 0.5522847498 * rad
  const r = (v) => +v.toFixed(4)
  return [
    `M${r(x + rad)} ${r(y)}`,
    `H${r(x + w - rad)}`,
    `C${r(x + w - rad + k)} ${r(y)} ${r(x + w)} ${r(y + rad - k)} ${r(x + w)} ${r(y + rad)}`,
    `V${r(y + h - rad)}`,
    `C${r(x + w)} ${r(y + h - rad + k)} ${r(x + w - rad + k)} ${r(y + h)} ${r(x + w - rad)} ${r(y + h)}`,
    `H${r(x + rad)}`,
    `C${r(x + rad - k)} ${r(y + h)} ${r(x)} ${r(y + h - rad + k)} ${r(x)} ${r(y + h - rad)}`,
    `V${r(y + rad)}`,
    `C${r(x)} ${r(y + rad - k)} ${r(x + rad - k)} ${r(y)} ${r(x + rad)} ${r(y)}`,
    'Z',
  ].join(' ')
}

/** Lado del módulo (mm, múltiplo de 0.05) para que entren el QR y 4 módulos de zona quieta por lado. */
export function moduloParaCuadro(lado, tamano) {
  return Math.floor((lado / (tamano + 8)) * 20) / 20
}

// ── Escena ────────────────────────────────────────────────────────────────
// Primitivas (mm): rect {x,y,w,h,fill,opacity}, path {d,fill|stroke,ancho},
// linea {x1,y1,x2,y2,stroke,ancho}, texto {x (izq), y (base), texto, fuente,
// tam (pt), fill, opacity, tracking (em)}, imagen {x,y,w,h,img}.

function textoCentrado(rec, cx, y, texto, fuenteClave, tam, extra = {}) {
  const w = anchoTexto(rec.fuentes[fuenteClave], texto, tam, extra.tracking ?? 0)
  return { t: 'texto', x: cx - w / 2, y, texto, fuente: fuenteClave, tam, w, ...extra }
}

function marcasDeCorte(trim, sangrado, largo = 7, ancho = 0.1) {
  const lineas = []
  const { x, y, w, h } = trim
  const off = sangrado
  for (const cx of [x, x + w]) {
    for (const cy of [y, y + h]) {
      const sx = cx === x ? -1 : 1
      const sy = cy === y ? -1 : 1
      lineas.push({ t: 'linea', x1: cx + sx * off, y1: cy, x2: cx + sx * (off + largo), y2: cy, stroke: COLOR.marcas, ancho })
      lineas.push({ t: 'linea', x1: cx, y1: cy + sy * off, x2: cx, y2: cy + sy * (off + largo), stroke: COLOR.marcas, ancho })
    }
  }
  return lineas
}

/** Medidas de la placa (mm, desde el borde superior del corte). */
export const PLACA = {
  trimW: 90,
  trimH: 130,
  sangrado: 3,
  margenPagina: 13, // página 116 × 156
  zonaLibre: 11, // arriba y abajo: precintos
  agujeroDesdeBorde: 7,
  radioTroquel: 6,
  logo: { y: 11, alto: 8 },
  titulo: { base: 26, tam: 16, tracking: 0.18 },
  bajada: { base: 31, tam: 7 },
  cuadro: { y: 34, lado: 68, radio: 2 },
  boyita: { base: 108.5, tam: 8, altoSello: 6 },
  linea2: { base: 113.5, tam: 7 },
  url: { base: 117.5, tam: 6.5, opacity: 0.7 },
}

/**
 * Escena de la placa. `conSello`: con el sello de La Boyita (si falta el
 * logo, sale el estampado "LOGO PENDIENTE — NO IMPRIMIR"). Sin sello es una
 * versión final válida: solo el texto dorado.
 */
export function escenaPlaca(rec, { conSello }) {
  const P = PLACA
  const W = P.trimW + 2 * P.margenPagina
  const H = P.trimH + 2 * P.margenPagina
  const trim = { x: P.margenPagina, y: P.margenPagina, w: P.trimW, h: P.trimH }
  const bleed = { x: trim.x - P.sangrado, y: trim.y - P.sangrado, w: trim.w + 2 * P.sangrado, h: trim.h + 2 * P.sangrado }
  const ox = trim.x
  const oy = trim.y
  const cx = ox + P.trimW / 2
  const items = []
  const avisos = []

  items.push({ t: 'rect', ...bleed, fill: COLOR.fondo })

  // Logo Prius
  const lp = rec.logoPrius
  const logoW = (P.logo.alto * lp.ancho) / lp.alto
  items.push({ t: 'imagen', x: cx - logoW / 2, y: oy + P.logo.y, w: logoW, h: P.logo.alto, img: lp, nombre: 'prius' })

  // MI PRIUS + bajada
  items.push(textoCentrado(rec, cx, oy + P.titulo.base, 'MI PRIUS', 'titulo', P.titulo.tam, { fill: COLOR.goldText, tracking: P.titulo.tracking }))
  items.push(textoCentrado(rec, cx, oy + P.bajada.base, 'Escaneá y pedí sin moverte de tu lugar', 'texto', P.bajada.tam, { fill: COLOR.blanco }))

  // Cuadro blanco + QR
  const qr = crearQR()
  const cuadroX = cx - P.cuadro.lado / 2
  const cuadroY = oy + P.cuadro.y
  items.push({ t: 'path', d: pathRectRedondeado(cuadroX, cuadroY, P.cuadro.lado, P.cuadro.lado, P.cuadro.radio), fill: COLOR.blanco })
  const modulo = moduloParaCuadro(P.cuadro.lado, qr.tamano)
  const ladoQR = modulo * qr.tamano
  const qx = cuadroX + (P.cuadro.lado - ladoQR) / 2
  const qy = cuadroY + (P.cuadro.lado - ladoQR) / 2
  items.push({ t: 'path', d: pathQR(qr, qx, qy, modulo), fill: COLOR.negroQR, esQR: true })

  // Línea de La Boyita
  const textoBoyita = 'PEDÍ A LA BOYITA CAFÉ'
  const wTexto = anchoTexto(rec.fuentes.textoSemi, textoBoyita, P.boyita.tam)
  const yBase = oy + P.boyita.base
  let provisoria = false
  if (!conSello) {
    items.push({ t: 'texto', x: cx - wTexto / 2, y: yBase, texto: textoBoyita, fuente: 'textoSemi', tam: P.boyita.tam, fill: COLOR.goldText })
  } else {
    // Sello crema centrado con la altura de las mayúsculas del texto.
    const capMm = (rec.fuentes.textoSemi.fk.capHeight / rec.fuentes.textoSemi.fk.unitsPerEm) * P.boyita.tam * MM_POR_PT
    const centroY = yBase - capMm / 2
    const selloH = P.boyita.altoSello
    const pad = 0.9
    const lb = rec.logoBoyita
    const logoH = selloH - 2 * pad
    const logoW = lb ? (logoH * lb.ancho) / lb.alto : 12
    const selloW = logoW + 2 * pad + 0.6
    const gap = 2
    const total = selloW + gap + wTexto
    const x0 = cx - total / 2
    const selloY = centroY - selloH / 2
    items.push({ t: 'path', d: pathRectRedondeado(x0, selloY, selloW, selloH, 1.2), fill: COLOR.crema })
    if (lb) {
      items.push({ t: 'imagen', x: x0 + (selloW - logoW) / 2, y: selloY + pad, w: logoW, h: logoH, img: lb, nombre: 'laboyita' })
    } else {
      provisoria = true
      items.push(textoCentrado(rec, x0 + selloW / 2, centroY + 0.7, 'LA BOYITA', 'textoSemi', 5, { fill: COLOR.verdeBoyita }))
    }
    items.push({ t: 'texto', x: x0 + selloW + gap, y: yBase, texto: textoBoyita, fuente: 'textoSemi', tam: P.boyita.tam, fill: COLOR.goldText })
  }

  items.push(textoCentrado(rec, cx, oy + P.linea2.base, 'Tu unidad · Tus reservas · Actividades', 'texto', P.linea2.tam, { fill: COLOR.blanco }))
  items.push(textoCentrado(rec, cx, oy + P.url.base, URL_VISIBLE, 'texto', P.url.tam, { fill: COLOR.blanco, opacity: P.url.opacity }))

  items.push(...marcasDeCorte(trim, P.sangrado))

  if (provisoria) {
    avisos.push('Falta scripts/qr-placa/assets/laboyita-logo.(svg|png): placa con sello PROVISORIA.')
    // Estampado rojo: sobre el sello y en el margen (fuera del sangrado).
    items.push(...estampado(rec, cx, H / 2, W))
    items.push(textoCentrado(rec, W / 2, 6, 'PROVISORIA — LOGO PENDIENTE — NO IMPRIMIR', 'textoSemi', 7, { fill: COLOR.rojo }))
    items.push(textoCentrado(rec, W / 2, H - 4, 'PROVISORIA — LOGO PENDIENTE — NO IMPRIMIR', 'textoSemi', 7, { fill: COLOR.rojo }))
  }

  return {
    nombre: conSello ? 'placa' : 'placa-sin-sello',
    W,
    H,
    trim,
    bleed,
    items,
    avisos,
    provisoria,
    qr: { ...qr, modulo, lado: ladoQR, x: qx, y: qy, cuadro: { x: cuadroX, y: cuadroY, lado: P.cuadro.lado } },
    dpi: {
      prius: dpiEfectivos(lp, P.logo.alto),
      ...(conSello && rec.logoBoyita ? { laboyita: dpiEfectivos(rec.logoBoyita, P.boyita.altoSello - 1.8) } : {}),
    },
  }
}

/** "LOGO PENDIENTE — NO IMPRIMIR" en diagonal, rojo, sin tapar el QR. */
function estampado(rec, cx, cy) {
  const t = 'LOGO PENDIENTE — NO IMPRIMIR'
  const tam = 11
  const w = anchoTexto(rec.fuentes.titulo, t, tam)
  // Va sobre la franja de La Boyita (debajo del QR), girado apenas.
  return [{ t: 'texto', x: cx - w / 2, y: cy + 44, texto: t, fuente: 'titulo', tam, fill: COLOR.rojo, rot: -4, cxRot: cx, cyRot: cy + 42 }]
}

/** Troquel: solo la línea de corte (90 × 130, radio 6) sobre la misma página. */
export function escenaTroquel() {
  const P = PLACA
  const W = P.trimW + 2 * P.margenPagina
  const H = P.trimH + 2 * P.margenPagina
  const trim = { x: P.margenPagina, y: P.margenPagina, w: P.trimW, h: P.trimH }
  const bleed = { x: trim.x - P.sangrado, y: trim.y - P.sangrado, w: trim.w + 2 * P.sangrado, h: trim.h + 2 * P.sangrado }
  return {
    nombre: 'troquel',
    W,
    H,
    trim,
    bleed,
    items: [{ t: 'path', d: pathRectRedondeado(trim.x, trim.y, trim.w, trim.h, P.radioTroquel), stroke: COLOR.troquel, ancho: 0.1 }],
    avisos: [],
  }
}

/** Cartel A4/A5: mismo QR grande y el mismo estilo. Sin sangrado (va a una impresora común). */
export function escenaCartel(rec, formato) {
  const [W, H] = formato === 'A4' ? [210, 297] : [148, 210]
  const s = W / 148 // escala respecto del A5
  const cx = W / 2
  const items = [{ t: 'rect', x: 0, y: 0, w: W, h: H, fill: COLOR.fondo }]
  const lp = rec.logoPrius
  const logoH = Math.min(14 * s, (lp.alto / 300) * 25.4) // ≥ 300 dpi
  const logoW = (logoH * lp.ancho) / lp.alto
  let y = 14 * s
  items.push({ t: 'imagen', x: cx - logoW / 2, y, w: logoW, h: logoH, img: lp, nombre: 'prius' })
  y += logoH + 12 * s
  items.push(textoCentrado(rec, cx, y, 'MI PRIUS', 'titulo', 26 * s, { fill: COLOR.goldText, tracking: 0.18 }))
  const titulo = 'PEDÍ DESDE TU CARPA O SOMBRILLA'
  let tamTitulo = 17 * s
  const maxW = W - 24 * s
  const wT = anchoTexto(rec.fuentes.titulo, titulo, tamTitulo, 0.02)
  if (wT > maxW) tamTitulo *= maxW / wT
  y += 10 * s
  items.push(textoCentrado(rec, cx, y, titulo, 'titulo', tamTitulo, { fill: COLOR.blanco, tracking: 0.02 }))

  const lado = 96 * s
  const cuadroY = y + 8 * s
  const qr = crearQR()
  items.push({ t: 'path', d: pathRectRedondeado(cx - lado / 2, cuadroY, lado, lado, 3 * s), fill: COLOR.blanco })
  const modulo = moduloParaCuadro(lado, qr.tamano)
  const ladoQR = modulo * qr.tamano
  const qx = cx - ladoQR / 2
  const qy = cuadroY + (lado - ladoQR) / 2
  items.push({ t: 'path', d: pathQR(qr, qx, qy, modulo), fill: COLOR.negroQR, esQR: true })

  y = cuadroY + lado + 13 * s
  items.push(textoCentrado(rec, cx, y, 'Escaneá y pedí a La Boyita Café sin moverte de tu lugar', 'texto', 11 * s, { fill: COLOR.blanco }))
  y += 8 * s
  items.push(textoCentrado(rec, cx, y, 'PEDÍ A LA BOYITA CAFÉ', 'textoSemi', 12 * s, { fill: COLOR.goldText }))
  y += 8 * s
  items.push(textoCentrado(rec, cx, y, 'Tu unidad · Tus reservas · Actividades', 'texto', 10 * s, { fill: COLOR.blanco }))
  items.push(textoCentrado(rec, cx, H - 10 * s, URL_VISIBLE, 'texto', 10 * s, { fill: COLOR.blanco, opacity: 0.7 }))

  return {
    nombre: `cartel-${formato}`,
    W,
    H,
    trim: { x: 0, y: 0, w: W, h: H },
    bleed: { x: 0, y: 0, w: W, h: H },
    items,
    avisos: [],
    qr: { ...qr, modulo, lado: ladoQR, x: qx, y: qy },
    dpi: { prius: dpiEfectivos(lp, logoH) },
  }
}

// ── Renderer SVG ──────────────────────────────────────────────────────────
const FAMILIA = { titulo: 'PlacaTitulo', texto: 'PlacaTexto', textoSemi: 'PlacaTextoSemi' }

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function aSvg(escena, rec) {
  const caras = Object.entries(FAMILIA)
    .map(([k, fam]) => `@font-face{font-family:'${fam}';src:url(data:font/ttf;base64,${rec.fuentes[k].bytes.toString('base64')}) format('truetype');}`)
    .join('')
  const partes = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${escena.W}mm" height="${escena.H}mm" viewBox="0 0 ${escena.W} ${escena.H}">`,
    `<style>${caras}text{font-kerning:none;font-variant-ligatures:none;}</style>`,
    `<rect x="0" y="0" width="${escena.W}" height="${escena.H}" fill="#FFFFFF"/>`,
  ]
  for (const it of escena.items) {
    if (it.t === 'rect') {
      partes.push(`<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.fill}"${it.opacity != null ? ` fill-opacity="${it.opacity}"` : ''}/>`)
    } else if (it.t === 'path') {
      partes.push(
        it.stroke
          ? `<path d="${it.d}" fill="none" stroke="${it.stroke}" stroke-width="${it.ancho}"/>`
          : `<path d="${it.d}" fill="${it.fill}"${it.esQR ? ' shape-rendering="crispEdges" data-qr="1"' : ''}/>`,
      )
    } else if (it.t === 'linea') {
      partes.push(`<line x1="${it.x1}" y1="${it.y1}" x2="${it.x2}" y2="${it.y2}" stroke="${it.stroke}" stroke-width="${it.ancho}"/>`)
    } else if (it.t === 'texto') {
      const tamMm = it.tam * MM_POR_PT
      const track = (it.tracking ?? 0) * tamMm
      const rot = it.rot ? ` transform="rotate(${it.rot} ${it.cxRot} ${it.cyRot})"` : ''
      partes.push(
        `<text x="${it.x}" y="${it.y}" font-family="${FAMILIA[it.fuente]}" font-size="${tamMm}" letter-spacing="${track}" fill="${it.fill}"${it.opacity != null ? ` fill-opacity="${it.opacity}"` : ''}${rot}>${esc(it.texto)}</text>`,
      )
    } else if (it.t === 'imagen') {
      partes.push(`<image x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" preserveAspectRatio="none" href="data:image/png;base64,${it.img.bytes.toString('base64')}"/>`)
    }
  }
  partes.push('</svg>')
  return partes.join('\n')
}

// ── Renderer PDF ──────────────────────────────────────────────────────────
function color(hex) {
  const n = parseInt(hex.slice(1), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

export async function aPdf(escena, rec, { titulo } = {}) {
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit)
  doc.setTitle(titulo ?? `Mi Prius — ${escena.nombre}`)
  doc.setAuthor('Prius Playa Grande')
  doc.setCreator('scripts/qr-placa/generar.mjs')
  const pt = (mm) => mm * PT_POR_MM
  const page = doc.addPage([pt(escena.W), pt(escena.H)])
  const Hpt = pt(escena.H)
  page.setTrimBox(pt(escena.trim.x), Hpt - pt(escena.trim.y + escena.trim.h), pt(escena.trim.w), pt(escena.trim.h))
  page.setBleedBox(pt(escena.bleed.x), Hpt - pt(escena.bleed.y + escena.bleed.h), pt(escena.bleed.w), pt(escena.bleed.h))

  const fuentes = {}
  const imagenes = new Map()
  for (const it of escena.items) {
    if (it.t === 'texto' && !fuentes[it.fuente]) fuentes[it.fuente] = await doc.embedFont(rec.fuentes[it.fuente].bytes, { subset: true })
    if (it.t === 'imagen' && !imagenes.has(it.img.ruta)) imagenes.set(it.img.ruta, await doc.embedPng(it.img.bytes))
  }

  for (const it of escena.items) {
    if (it.t === 'rect') {
      page.drawRectangle({ x: pt(it.x), y: Hpt - pt(it.y + it.h), width: pt(it.w), height: pt(it.h), color: color(it.fill), opacity: it.opacity ?? 1 })
    } else if (it.t === 'path') {
      // drawSvgPath usa coordenadas SVG (y hacia abajo) desde (x, y) arriba a la izquierda.
      if (it.stroke) page.drawSvgPath(it.d, { x: 0, y: Hpt, scale: PT_POR_MM, borderColor: color(it.stroke), borderWidth: pt(it.ancho) / PT_POR_MM })
      else page.drawSvgPath(it.d, { x: 0, y: Hpt, scale: PT_POR_MM, color: color(it.fill) })
    } else if (it.t === 'linea') {
      page.drawLine({ start: { x: pt(it.x1), y: Hpt - pt(it.y1) }, end: { x: pt(it.x2), y: Hpt - pt(it.y2) }, thickness: pt(it.ancho), color: color(it.stroke) })
    } else if (it.t === 'texto') {
      const track = (it.tracking ?? 0) * it.tam
      page.pushOperators(pushGraphicsState(), setCharacterSpacing(track))
      if (it.rot) {
        // Rotación alrededor del centro (mismo pivote que el SVG). En PDF el ángulo va al revés (y hacia arriba).
        const a = (-it.rot * Math.PI) / 180
        const px = pt(it.cxRot)
        const py = Hpt - pt(it.cyRot)
        const dx = pt(it.x) - px
        const dy = Hpt - pt(it.y) - py
        page.drawText(it.texto, {
          x: px + dx * Math.cos(a) - dy * Math.sin(a),
          y: py + dx * Math.sin(a) + dy * Math.cos(a),
          size: it.tam,
          font: fuentes[it.fuente],
          color: color(it.fill),
          opacity: it.opacity ?? 1,
          rotate: degrees(-it.rot),
        })
      } else {
        page.drawText(it.texto, { x: pt(it.x), y: Hpt - pt(it.y), size: it.tam, font: fuentes[it.fuente], color: color(it.fill), opacity: it.opacity ?? 1 })
      }
      page.pushOperators(setCharacterSpacing(0), popGraphicsState())
    } else if (it.t === 'imagen') {
      page.drawImage(imagenes.get(it.img.ruta), { x: pt(it.x), y: Hpt - pt(it.y + it.h), width: pt(it.w), height: pt(it.h) })
    }
  }
  return doc.save({ useObjectStreams: false })
}

// ── Rasterizado (Chrome vía Playwright) ───────────────────────────────────
export async function abrirNavegador() {
  const { chromium } = await import('@playwright/test')
  try {
    return await chromium.launch()
  } catch {
    // Sin el Chromium de Playwright: el Google Chrome instalado.
    return chromium.launch({ channel: 'chrome' })
  }
}

/** PNG del SVG a `dpi`. */
export async function rasterizar(navegador, svg, escena, dpi) {
  const ancho = Math.round((escena.W / 25.4) * dpi)
  const alto = Math.round((escena.H / 25.4) * dpi)
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 })
  const svgPx = svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, `width="${ancho}" height="${alto}"`)
  await pagina.setContent(`<!doctype html><html><body style="margin:0;background:#fff">${svgPx}</body></html>`)
  await pagina.evaluate(() => document.fonts.ready)
  const png = await pagina.screenshot({ type: 'png', clip: { x: 0, y: 0, width: ancho, height: alto } })
  await pagina.close()
  return png
}
