import { test, expect } from '@playwright/test'
import { CUENTAS, UNIDAD, prepararPagina, unidadDePrueba } from './soporte'

// /reservar (12/2026): la fila de título es la misma en Fechas, Lugar y
// Confirmar (eyebrow y título a la izquierda, stepper a la derecha), así que al
// cambiar de paso no se mueve nada fuera de la card. Y Fechas aprovecha la
// card: las dos columnas son un bloque centrado, sin huecos.
// Cambia el tamaño de la ventana adentro del test: corre solo en desktop-1440.

const UNIDADES = [UNIDAD, unidadDePrueba(20), unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]

function soloDesktop() {
  test.skip(test.info().project.name !== 'desktop-1440', 'cambia el tamaño de la ventana: solo desktop-1440')
}

/** Cajas de lo que está fuera de la card, más la card. */
async function medirShell(page) {
  // Con las fuentes cargadas (si no, el ancho de los tabs cambia un poco).
  await page.evaluate(() => document.fonts.ready)
  return page.evaluate(() => {
    const caja = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y, w: r.width, h: r.height }
    }
    return {
      stepper: caja('[data-stepper-reserva]'),
      titulo: caja('[data-titulo-reservar]'),
      cabecera: caja('[data-cabecera-reservar]'),
      hoja: caja('[data-hoja-reservar]'),
    }
  })
}

function mismaCaja(a, b, nombre) {
  expect(a, nombre).not.toBeNull()
  expect(b, nombre).not.toBeNull()
  for (const k of ['x', 'y', 'w', 'h']) {
    expect(Math.abs(a[k] - b[k]), `${nombre}: ${k} (${a[k]} vs ${b[k]})`).toBeLessThanOrEqual(1)
  }
}

for (const [ancho, alto] of [[1288, 693], [1440, 900], [1920, 1080]]) {
  test(`${ancho}×${alto}: stepper, título y card en el mismo lugar en Fechas, Lugar y Confirmar`, async ({ page }) => {
    soloDesktop()
    await page.setViewportSize({ width: ancho, height: alto })
    await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null, unidades: UNIDADES })
    await page.goto('/reservar')
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Elegí tus fechas')
    await expect(page.locator('[data-titulo-reservar] .eyebrow')).toContainText('Reservá online · Paso 1 de 3')
    // Stepper a la derecha del título, centrado con su bloque.
    const fechas = await medirShell(page)
    expect(fechas.stepper.x, 'el stepper a la derecha del título').toBeGreaterThan(fechas.titulo.x + fechas.titulo.w)
    const centroTitulo = fechas.titulo.y + fechas.titulo.h / 2
    const centroStepper = fechas.stepper.y + fechas.stepper.h / 2
    expect(Math.abs(centroTitulo - centroStepper), 'stepper centrado con el título').toBeLessThanOrEqual(1)

    await page.locator('.rv-calendario button.rdp-day_button:not([disabled])').nth(3).click()
    await page.locator('[data-tipo="carpa"]').click()
    await page.locator('[data-ver-lugares]').click()
    await expect(page.locator('[data-paso-lugar]')).toBeVisible()
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Elegí tu lugar')
    const lugar = await medirShell(page)

    await expect(page.locator('[data-cuerpo-marco] [data-celda="carpa-19"]')).toBeAttached({ timeout: 10000 })
    await page.locator('[data-elegi-por-mi]').click()
    await page.locator('[data-continuar-lugar]').click()
    await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Confirmá tu reserva')
    const confirmar = await medirShell(page)

    for (const [nombre, otro] of [['Lugar', lugar], ['Confirmar', confirmar]]) {
      mismaCaja(fechas.stepper, otro.stepper, `stepper Fechas/${nombre}`)
      mismaCaja(fechas.cabecera, otro.cabecera, `fila de título Fechas/${nombre}`)
      mismaCaja(fechas.hoja, otro.hoja, `card Fechas/${nombre}`)
      expect(Math.abs(fechas.titulo.h - otro.titulo.h), `alto del título Fechas/${nombre}`).toBeLessThanOrEqual(1)
    }
  })
}

for (const [ancho, alto] of [[1288, 693], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
  test(`${ancho}×${alto}: Fechas es un bloque centrado en la card, sin huecos ni scroll`, async ({ page }) => {
    soloDesktop()
    await page.setViewportSize({ width: ancho, height: alto })
    await prepararPagina(page, { cuenta: null, flow: null, unidades: UNIDADES })
    await page.goto('/reservar')
    await page.locator('.rv-calendario button.rdp-day_button:not([disabled])').nth(3).click()
    await page.locator('[data-tipo="carpa"]').click()
    await expect(page.locator('[data-resumen-fechas]')).not.toBeEmpty()
    await expect(page.locator('[data-ver-lugares]')).toBeEnabled()

    const m = await page.evaluate(() => {
      const r = (el) => el.getBoundingClientRect()
      const visible = (el) => {
        const s = getComputedStyle(el)
        const b = el.getBoundingClientRect()
        return s.display !== 'none' && s.visibility !== 'hidden' && b.height > 0
      }
      const hoja = document.querySelector('[data-hoja-reservar]')
      const estilo = getComputedStyle(hoja)
      const interior = {
        top: r(hoja).top + parseFloat(estilo.paddingTop),
        bottom: r(hoja).bottom - parseFloat(estilo.paddingBottom),
      }
      const bloque = document.querySelector('.rv-fechas')
      const izq = document.querySelector('.rv-col-calendario')
      const der = document.querySelector('.rv-col-datos')
      // Huecos verticales entre elementos consecutivos de cada columna (y
      // adentro de las acciones y de la lista de tipos).
      const huecos = []
      for (const cont of [izq, der, der.querySelector('.rv-tipos'), der.querySelector('.rv-acciones')]) {
        const hijos = [...cont.children].filter(visible).map(r).sort((a, b) => a.top - b.top)
        for (let i = 1; i < hijos.length; i++) huecos.push(Math.round(hijos[i].top - hijos[i - 1].bottom))
      }
      const calendario = document.querySelector('.rv-calendario .rdp-month_grid')
      const dia = document.querySelector('.rv-calendario .rdp-day')
      return {
        arriba: r(bloque).top - interior.top,
        abajo: interior.bottom - r(bloque).bottom,
        izquierda: r(bloque).left - r(hoja).left,
        derecha: r(hoja).right - r(bloque).right,
        huecos,
        topDer: r(der).top,
        topIzq: r(izq).top,
        centroPersonas: (r(der.querySelector('h2')).top + r(der.querySelector('h2')).bottom) / 2,
        centroCuando: (r(izq.querySelector('h2')).top + r(izq.querySelector('h2')).bottom) / 2,
        bottomBoton: r(document.querySelector('[data-ver-lugares]')).bottom,
        bottomResumen: r(document.querySelector('.rv-resumen-fechas')).bottom,
        anchoCalendario: r(calendario).width,
        anchoColumna: izq.clientWidth,
        bordeDer: getComputedStyle(der).borderLeftColor,
        dia: r(dia).height,
        semanas: document.querySelectorAll('.rv-calendario .rdp-week').length,
        sh: document.documentElement.scrollHeight,
        ih: window.innerHeight,
        bloqueScrollea: bloque.scrollHeight > bloque.clientHeight + 1,
      }
    })
    test.info().annotations.push({ type: 'medidas', description: JSON.stringify(m) })

    expect(m.sh, 'sin scroll de página').toBeLessThanOrEqual(m.ih)
    expect(m.bloqueScrollea, 'el bloque entra sin scroll interno').toBe(false)
    expect(Math.abs(m.arriba - m.abajo), `margen de arriba ${m.arriba} y de abajo ${m.abajo}`).toBeLessThanOrEqual(8)
    expect(Math.abs(m.izquierda - m.derecha), 'centrado horizontal').toBeLessThanOrEqual(2)
    for (const h of m.huecos) expect(h, `hueco vertical entre elementos (${m.huecos.join(', ')})`).toBeLessThanOrEqual(48)
    expect(Math.abs(m.topDer - m.topIzq), 'las dos columnas arrancan a la misma altura').toBeLessThanOrEqual(1)
    expect(Math.abs(m.centroPersonas - m.centroCuando), '"Personas" alineado con "¿Cuándo venís?"').toBeLessThanOrEqual(1)
    expect(Math.abs(m.bottomBoton - m.bottomResumen), 'el botón alineado con el resumen de fechas').toBeLessThanOrEqual(1)
    expect(Math.abs(m.anchoCalendario - m.anchoColumna), 'el calendario ocupa el ancho de su columna').toBeLessThanOrEqual(1)
    expect(m.bordeDer, 'la línea entre columnas').toBe('rgb(237, 240, 237)')
    expect(m.semanas, '6 semanas fijas').toBe(6)
    expect(m.dia).toBeGreaterThanOrEqual(32)
    expect(m.dia).toBeLessThanOrEqual(56)
  })
}
