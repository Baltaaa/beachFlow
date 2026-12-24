import { test, expect } from '@playwright/test'
import { CUENTAS, UNIDAD, prepararPagina, unidadDePrueba, verificarShellReservar } from './soporte'

// /reservar en una sola página (12/2026, LayoutReservar): de Fechas a Lugar y
// de Lugar a Confirmar el shell (foto, navbar, título, stepper y card) es el
// mismo nodo: no se vuelve a montar. Solo cambia el contenido de la card.

const UNIDADES = [UNIDAD, unidadDePrueba(20), unidadDePrueba(1, { tipo: 'sombrilla', fila: 7, capacidad: 4 })]

test('Fechas → Lugar → Confirmar: el shell no se vuelve a montar y la fila de título cambia', async ({ page }) => {
  await prepararPagina(page, { cuenta: CUENTAS.confirmado, flow: null, unidades: UNIDADES })
  await page.goto('/reservar')
  const shell = page.locator('[data-shell-reservar]')
  await expect(shell).toHaveCount(1)
  const id = await shell.getAttribute('data-shell-id')
  await verificarShellReservar(page)
  // El nodo DOM del shell, marcado: si se vuelve a montar, la marca se pierde.
  await shell.evaluate((el) => (el.__marcaShell = 'fechas'))

  await page.locator('.rv-calendario button.rdp-day_button:not([disabled])').nth(3).click()
  await page.locator('[data-tipo="carpa"]').click()
  await page.locator('[data-ver-lugares]').click()
  await expect(page).toHaveURL(/\/reservar\/lugar$/)
  await expect(page.locator('[data-paso-lugar]')).toBeVisible()
  await expect(shell).toHaveAttribute('data-shell-id', id)
  expect(await shell.evaluate((el) => el.__marcaShell)).toBe('fechas')
  await verificarShellReservar(page)
  if (page.viewportSize().width >= 768 && page.viewportSize().height > 620) {
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Elegí tu lugar')
  }

  await expect(page.locator('[data-cuerpo-marco] [data-celda="carpa-19"]')).toBeAttached({ timeout: 10000 })
  await page.locator('[data-elegi-por-mi]').click()
  await page.locator('[data-continuar-lugar]').click()
  await expect(page).toHaveURL(/\/reservar\/confirmar$/)
  await expect(page.getByText('Hola, Mariana')).toBeVisible({ timeout: 10000 })
  await expect(shell).toHaveAttribute('data-shell-id', id)
  expect(await shell.evaluate((el) => el.__marcaShell)).toBe('fechas')
  await verificarShellReservar(page)
  if (page.viewportSize().width >= 768 && page.viewportSize().height > 620) {
    await expect(page.locator('[data-titulo-reservar]')).toContainText('Confirmá tu reserva')
  }
})
