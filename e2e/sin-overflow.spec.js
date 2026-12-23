import { test, expect } from '@playwright/test'
import { CUENTAS, LOCAL_ACTIVO, LOCALES, prepararPagina } from './soporte'

// Móvil "como app" (12/2026): ninguna página scrollea a lo ancho, ni el
// checkout de la carta por dentro (en un iPhone, el sheet quedaba corrido y
// cortado a la izquierda: los inputs de nombre y apellido se desbordaban).
// Corre una vez (desktop-1440) y recorre los anchos de celular.

const ANCHOS = [360, 390, 430]
const RUTAS = ['/', '/mi-prius', '/mi-prius/pedir/laboyita', '/reservar']

const unaVez = () => test.skip(test.info().project.name !== 'desktop-1440', 'Recorre los anchos de celular desde un solo proyecto')

async function sinDesborde(page, donde) {
  const { documento, sheet } = await page.evaluate(() => {
    const d = document.documentElement
    const cuerpo = document.querySelector('.pd-sheet-cuerpo')
    return {
      documento: d.scrollWidth - d.clientWidth,
      sheet: cuerpo ? cuerpo.scrollWidth - cuerpo.clientWidth : 0,
    }
  })
  expect(documento, `${donde}: scroll horizontal de la página`).toBe(0)
  expect(sheet, `${donde}: scroll horizontal dentro del checkout`).toBe(0)
}

for (const ancho of ANCHOS) {
  test.describe(`${ancho}px`, () => {
    test.use({ viewport: { width: ancho, height: 800 }, hasTouch: true })

    test('sin scroll horizontal en la landing, Mi Prius, la carta y /reservar', async ({ page }) => {
      unaVez()
      await prepararPagina(page, { cuenta: null, flow: null, pedidos: { locales: [LOCAL_ACTIVO, LOCALES[1]] } })
      for (const ruta of RUTAS) {
        await page.goto(ruta)
        await page.waitForLoadState('networkidle')
        await sinDesborde(page, ruta)
      }
    })

    test('el checkout abierto entra a lo ancho, con nombre y apellido apilados y el botón a la vista', async ({ page }) => {
      unaVez()
      await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null, pedidos: { locales: [LOCAL_ACTIVO, LOCALES[1]] } })
      await page.goto('/mi-prius/pedir/laboyita')
      await page.getByRole('button', { name: 'Agregar Café con leche' }).click()
      await page.getByRole('button', { name: 'Agregar Tostado de jamón y queso' }).click()
      await page.locator('[data-ver-pedido]').click()
      const sheet = page.locator('[data-checkout]')
      await expect(sheet).toBeVisible()
      await sinDesborde(page, 'checkout')

      const caja = await sheet.boundingBox()
      expect(Math.round(caja.x)).toBe(0)
      expect(Math.round(caja.width)).toBe(ancho)

      // Por debajo de 420px, nombre y apellido uno debajo del otro; los
      // inputs, a 16px como mínimo (iOS no hace zoom al enfocarlos).
      const nombre = await sheet.getByLabel('Nombre').boundingBox()
      const apellido = await sheet.getByLabel('Apellido').boundingBox()
      if (ancho < 420) expect(apellido.y).toBeGreaterThan(nombre.y + nombre.height - 1)
      for (const campo of await sheet.locator('input, textarea').all()) {
        const tamano = await campo.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
        expect(tamano).toBeGreaterThanOrEqual(16)
      }

      // Tocar Apellido no corre el sheet (era el bug del iPhone).
      await sheet.getByLabel('Apellido').focus()
      expect(await page.locator('.pd-sheet-cuerpo').evaluate((el) => el.scrollLeft)).toBe(0)

      // El botón de enviar, fijo abajo y entero a la vista; la página de atrás, bloqueada.
      const boton = await sheet.locator('[data-enviar-pedido]').boundingBox()
      expect(boton.y + boton.height).toBeLessThanOrEqual(800)
      expect(boton.height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')
    })
  })
}
