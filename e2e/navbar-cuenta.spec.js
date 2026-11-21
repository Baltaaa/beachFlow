import { test, expect } from '@playwright/test'
import { CUENTAS, prepararPagina } from './soporte'
import { hoyArgentinaISO } from '../src/features/reservas/fechas'

// Fase 6B, Tarea 4 — cuenta del cliente en el navbar, con la sesión y
// mi_cuenta() simulados (ver soporte.js). Cubre los tres estados (sin sesión,
// confirmado con y sin unidad hoy, pendiente), el menú, que "Ingresar" vuelva
// a la misma página, que en mobile "RESERVÁ" y la cuenta estén a la vista sin
// abrir el burger y que ningún elemento del header se pise con otro en ningún
// ancho. Corre en los 5 proyectos (360, 390, 768, 1024 y 1440). Las capturas
// del navbar son de no-regresión.

// Un reintento, igual que no-regresion.spec.js: son capturas pixel a pixel y
// el header anima 700 ms al scrollear; con la suite en paralelo a veces se
// captura a mitad de la transición.
test.describe.configure({ retries: 1 })

const HOY = hoyArgentinaISO()
const conUnidadHoy = {
  ...CUENTAS.confirmado,
  unidades_vigentes: [
    { tipo: 'sombrilla', numero: 7, tipo_alquiler: 'dia', desde: HOY, hasta: HOY },
    { tipo: 'carpa', numero: 133, tipo_alquiler: 'temporada', desde: '2026-01-01', hasta: '2099-12-31' },
  ],
}
const sinUnidadHoy = {
  ...CUENTAS.confirmado,
  unidades_vigentes: [{ tipo: 'carpa', numero: 40, tipo_alquiler: 'dia', desde: '2099-01-01', hasta: '2099-01-01' }],
}

const esDesktop = (page) => page.viewportSize().width >= 768
const cabecera = (page) => page.locator(esDesktop(page) ? 'header.md\\:block' : 'header.md\\:hidden')

async function capturarNavbar(page, nombre) {
  // Arriba de todo (header transparente sobre el hero) y scrolleado.
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(1500)
  const ancho = page.viewportSize().width
  await expect(page).toHaveScreenshot(`navbar-${nombre}-arriba.png`, { clip: { x: 0, y: 0, width: ancho, height: 120 }, maxDiffPixelRatio: 0.01 })
  await page.evaluate(() => window.scrollTo(0, 1400))
  await page.waitForTimeout(1500)
  await expect(page).toHaveScreenshot(`navbar-${nombre}-scrolleado.png`, { clip: { x: 0, y: 0, width: ancho, height: 100 }, maxDiffPixelRatio: 0.01 })
  await page.evaluate(() => window.scrollTo(0, 0))
}

test('sin sesión: "Ingresar" lleva a Google y vuelve a la misma página', async ({ page }) => {
  await prepararPagina(page, { cuenta: null })
  const authorize = []
  await page.route('**/auth/v1/authorize**', (route) => {
    authorize.push(new URL(route.request().url()))
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>google</p>' })
  })
  await page.goto('/?utm_source=test')
  const ingresar = cabecera(page).locator('[data-ingresar-navbar]')
  await expect(ingresar).toBeVisible()
  await expect(cabecera(page).locator('[data-cuenta-navbar]')).toHaveCount(0)
  // El texto se ve desde 1280px; por debajo, y en mobile, solo el ícono.
  if (page.viewportSize().width >= 1280) await expect(ingresar).toHaveText('Ingresar')
  else await expect(ingresar.getByText('Ingresar')).toBeHidden()
  await capturarNavbar(page, 'sin-sesion')

  await ingresar.click()
  await expect.poll(() => authorize.length).toBe(1)
  expect(authorize[0].searchParams.get('provider')).toBe('google')
  const vuelta = new URL(authorize[0].searchParams.get('redirect_to'))
  expect(vuelta.pathname).toBe('/')
  expect(vuelta.searchParams.get('utm_source')).toBe('test')
  expect(vuelta.searchParams.has('reserva')).toBe(false)
})

test('confirmado con unidad hoy: chip "Mariana · Carpa 133" y menú', async ({ page }) => {
  await prepararPagina(page, { cuenta: conUnidadHoy })
  await page.route('**/auth/v1/logout**', (route) => route.fulfill({ status: 204, body: '' }))
  await page.goto('/')
  const chip = cabecera(page).locator('[data-cuenta-navbar] > button')
  await expect(chip).toHaveAttribute('aria-label', 'Tu cuenta: Mariana · Carpa 133')

  const texto = cabecera(page).locator('[data-texto-chip]')
  if (page.viewportSize().width >= 1280) await expect(texto).toHaveText('Mariana · Carpa 133')
  else await expect(texto).toBeHidden() // por debajo de 1280 y en mobile: solo la foto
  await expect(cabecera(page).locator('[data-punto-pendiente]')).toHaveCount(0)
  await capturarNavbar(page, 'confirmado')

  await chip.click()
  const menu = page.getByRole('menu', { name: 'Tu cuenta' })
  await expect(menu).toBeVisible()
  await expect(menu.getByText('Mariana Gómez')).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Mi cuenta' })).toHaveAttribute('href', '/mi-cuenta')
  await expect(menu.getByRole('menuitem', { name: 'Mis reservas' })).toHaveAttribute('href', '/mi-cuenta/reservas')
  await expect(menu.getByText('Tu cuenta se confirma en recepción')).toHaveCount(0)
  const caja = await menu.boundingBox()
  expect(caja.x).toBeGreaterThanOrEqual(0)
  expect(caja.x + caja.width).toBeLessThanOrEqual(page.viewportSize().width)
  await page.waitForTimeout(500) // fin de la animación de entrada
  await page.screenshot({ path: `test-results/navbar-menu-${test.info().project.name}.png` })

  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await chip.click()
  await menu.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
  await expect(cabecera(page).locator('[data-ingresar-navbar]')).toBeVisible()
})

test('confirmado sin unidad hoy: solo el nombre', async ({ page }) => {
  await prepararPagina(page, { cuenta: sinUnidadHoy })
  await page.goto('/')
  await expect(cabecera(page).locator('[data-cuenta-navbar] > button')).toHaveAttribute('aria-label', 'Tu cuenta: Mariana')
})

test('pendiente: nombre de Google, punto de aviso y "se confirma en recepción"', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.pendiente, nombreGoogle: 'Lucía Pérez' })
  await page.goto('/')
  const chip = cabecera(page).locator('[data-cuenta-navbar] > button')
  await expect(chip).toHaveAttribute('aria-label', 'Tu cuenta: Lucía (Tu cuenta se confirma en recepción)')
  await expect(cabecera(page).locator('[data-punto-pendiente]')).toBeVisible()
  await capturarNavbar(page, 'pendiente')
  await chip.click()
  await expect(page.getByRole('menu', { name: 'Tu cuenta' }).getByText('Tu cuenta se confirma en recepción')).toBeVisible()
})

// Los elementos del header visible, en el orden en que se ven: logo, links de
// la navegación (desktop), RESERVÁ, cuenta y burger (mobile).
async function cajasHeader(page) {
  return page.evaluate(() => {
    const h = [...document.querySelectorAll('header')].find((e) => getComputedStyle(e).display !== 'none')
    const els = [...h.querySelectorAll('img, nav > button, [data-grupo-derecha] > *')]
    return els.map((el) => {
      const r = el.getBoundingClientRect()
      const nombre =
        el.tagName === 'IMG' ? 'logo' : el.matches('[data-reserva-navbar]') ? 'reservá' : el.matches('[aria-label="Menu"]') ? 'burger' : el.closest('nav') ? `nav ${el.textContent.trim()}` : 'cuenta'
      return { nombre, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }
    })
  })
}

async function verificarSinSuperposicion(page, etiqueta) {
  const ancho = page.viewportSize().width
  const cajas = await cajasHeader(page)
  expect(cajas.map((c) => c.nombre).filter((n) => !n.startsWith('nav ')), etiqueta).toEqual(
    ancho >= 768 ? ['logo', 'reservá', 'cuenta'] : ['logo', 'reservá', 'cuenta', 'burger'],
  )
  for (const c of cajas) {
    expect(c.width, `${etiqueta}: ${c.nombre} visible`).toBeGreaterThan(0)
    expect(c.left, `${etiqueta}: ${c.nombre} dentro de la pantalla`).toBeGreaterThanOrEqual(0)
    expect(c.right, `${etiqueta}: ${c.nombre} dentro de la pantalla`).toBeLessThanOrEqual(ancho)
    // Los links de la navegación, en una sola línea.
    if (c.nombre.startsWith('nav ')) expect(c.height, `${etiqueta}: ${c.nombre} en una línea`).toBeLessThan(40)
  }
  // Van en fila: cada uno termina (con aire) antes de que empiece el siguiente.
  for (let i = 1; i < cajas.length; i++) {
    expect(cajas[i - 1].right + 4, `${etiqueta}: ${cajas[i - 1].nombre} pisa ${cajas[i].nombre}`).toBeLessThanOrEqual(cajas[i].left)
  }
}

const ESTADOS = [
  { nombre: 'sin sesión', cuenta: null },
  // Nombre largo a propósito: el texto del chip se corta antes de pisar nada.
  { nombre: 'confirmado', cuenta: { ...conUnidadHoy, cliente: { ...conUnidadHoy.cliente, nombre: 'Maximiliano' } } },
  { nombre: 'pendiente', cuenta: CUENTAS.pendiente, nombreGoogle: 'Lucía Pérez' },
]

async function esperarCuenta(page) {
  await expect(
    cabecera(page).locator('[data-grupo-derecha] [data-ingresar-navbar], [data-grupo-derecha] [data-cuenta-navbar]'),
  ).toBeVisible()
}

test('mobile: RESERVÁ y la cuenta a la vista sin abrir el burger', async ({ page }) => {
  test.skip(esDesktop(page), 'solo mobile')
  // prepararPagina se puede repetir: la última ruta y el último init script
  // registrados son los que valen, y cada goto arranca la app de cero.
  for (const estado of ESTADOS) {
    await prepararPagina(page, { cuenta: estado.cuenta, nombreGoogle: estado.nombreGoogle })
    await page.goto('/')
    const header = cabecera(page)
    const burger = header.getByRole('button', { name: 'Menu' })
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(header.locator('[data-reserva-navbar]'), estado.nombre).toBeVisible()
    await esperarCuenta(page)
    const cuenta = header.locator('[data-grupo-derecha] [data-ingresar-navbar], [data-grupo-derecha] [data-cuenta-navbar] > button')
    const caja = await cuenta.boundingBox()
    expect(caja.width, `${estado.nombre}: cuenta 44×44`).toBeGreaterThanOrEqual(44)
    expect(caja.height, `${estado.nombre}: cuenta 44×44`).toBeGreaterThanOrEqual(44)
    for (const y of [0, 1400]) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y)
      await page.waitForTimeout(900)
      await verificarSinSuperposicion(page, `${estado.nombre}, scroll ${y}`)
    }
  }

  // El menú desplegable ya no repite RESERVÁ ni WhatsApp/Contacto.
  await page.evaluate(() => window.scrollTo(0, 0))
  await cabecera(page).getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByText('Navegación')).toBeVisible()
  await expect(page.getByText('RESERVÁ TU LUGAR')).toHaveCount(0)
  const menuMobile = page.locator('div.fixed.inset-0', { hasText: 'Navegación' })
  await expect(menuMobile.getByText(/whatsapp|contacto/i)).toHaveCount(0)
  await expect(menuMobile.locator('a[href*="wa.me"]')).toHaveCount(0)
  await expect(menuMobile.getByRole('button')).toHaveCount(3) // solo las 3 secciones
  // Con el menú abierto, RESERVÁ sigue en la barra y lleva al cotizador.
  await cabecera(page).locator('[data-reserva-navbar]').click()
  await expect(page.getByText('Navegación')).toHaveCount(0)
  await expect(page.locator('#contacto')).toBeInViewport()
})

test('ningún elemento del header se pisa con otro (arriba y scrolleado)', async ({ page }) => {
  for (const estado of ESTADOS) {
    await prepararPagina(page, { cuenta: estado.cuenta, nombreGoogle: estado.nombreGoogle })
    await page.goto('/')
    await esperarCuenta(page)
    for (const y of [0, 1400]) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y)
      await page.waitForTimeout(900)
      await verificarSinSuperposicion(page, `${estado.nombre}, ${page.viewportSize().width}px, scroll ${y}`)
    }
  }
})

test('ningún elemento del header se pisa con otro en ningún ancho (320 a 1920)', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop-1440', 'el barrido de anchos corre una vez')
  // 3 estados × 21 anchos × 2 scrolls con la animación del header.
  test.setTimeout(240000)
  const ANCHOS = [320, 360, 375, 390, 414, 480, 600, 767, 768, 800, 834, 900, 1000, 1023, 1024, 1100, 1180, 1279, 1280, 1366, 1920]
  for (const estado of ESTADOS) {
    await prepararPagina(page, { cuenta: estado.cuenta, nombreGoogle: estado.nombreGoogle })
    await page.goto('/')
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: 900 })
      await esperarCuenta(page)
      for (const y of [0, 1400]) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y)
        await page.waitForTimeout(800)
        await verificarSinSuperposicion(page, `${estado.nombre}, ${ancho}px, scroll ${y}`)
      }
    }
  }
})
