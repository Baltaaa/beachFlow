import { useState } from 'react'
import ShellCuenta from '../../cuenta/pagina/ShellCuenta'
import StepperReserva, { StepperCompacto } from './StepperReserva'

/**
 * /reservar en una sola página (12/2026): lo único que dibuja la estructura
 * de todos los pasos (Fechas, Lugar, Confirmar, el simulador, Listo y
 * "pausadas"). Foto del balneario de fondo con sus sombras, el navbar siempre
 * oscuro, la fila de título, el stepper y UNA card blanca del mismo ancho
 * (min(1120px, 100% − 48px)) con el alto que queda (regla sin scroll).
 *
 * Reservar.jsx lo monta una sola vez y los pasos se renderizan adentro de la
 * card (<Outlet />): al cambiar de paso no se desmonta nada de esto; solo el
 * contenido de la card hace un fundido corto (`key` = paso).
 * `data-shell-id` es estable mientras el shell vive (los tests lo usan para
 * verificar que no se volvió a montar).
 */
export default function LayoutReservar({ paso, titulo, stepper = null, stepperCompacto = null, franja = null, extra = null, children }) {
  const [shellId] = useState(() => Math.random().toString(36).slice(2, 10))
  const enFila = paso !== 'fechas' && paso !== 'pausadas'
  return (
    // `ancho` solo cambia una clase (en mobile, el plano casi de borde a borde).
    <ShellCuenta pantalla fondo ancho={paso === 'lugar'}>
      <div className="rv-layout" data-shell-reservar data-shell-id={shellId} data-paso-actual={paso}>
        {extra}
        <div className={`rv-cabecera${enFila ? ' rv-cabecera-fila' : ''}`}>
          {titulo && (
            <header className={`rv-titulo${enFila ? ' rv-titulo-chico' : ' rv-titulo-fechas'}`} data-titulo-reservar>
              <div className="eyebrow">
                <span /> {titulo.eyebrow}
              </div>
              {/* Fechas lleva el H1 de la página; el resto, el mismo dibujo más chico. */}
              {enFila ? (
                <h1 className="rv-titulo-texto">
                  {titulo.texto} <em>{titulo.destacado}</em>
                  {titulo.chip && <span className="rv-chip-simulacion">{titulo.chip}</span>}
                </h1>
              ) : (
                <h1 className="rv-titulo-texto">
                  {titulo.texto} <em>{titulo.destacado}</em>
                </h1>
              )}
            </header>
          )}
          {stepper && <StepperReserva paso={stepper} />}
        </div>
        {stepperCompacto && <StepperCompacto paso={stepperCompacto} />}
        {franja}
        <div className="rv-hoja" data-hoja-reservar data-paso={paso}>
          <div key={paso} className="rv-paso-area rv-hoja-contenido">
            {children}
          </div>
        </div>
      </div>
    </ShellCuenta>
  )
}
