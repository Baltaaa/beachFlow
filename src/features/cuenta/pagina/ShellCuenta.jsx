import { useState } from 'react'
import '../../../styles/mi-cuenta.css'
import Navbar from '../../../components/landing/Navbar'
import { avatarDe, iniciales } from '../datosCuenta'

// Shell de Mi Prius: el diseño de Bolt (src/styles/mi-cuenta.css, todo bajo
// .prius-account) con el header de la landing (Navbar), el mismo en toda la
// web (12/2026: antes tenía su propia topbar). Lo usan /mi-prius, /r/:codigo
// y /reservar.

// Foto del hero en varios anchos: el celular baja la de 640/960 px en vez de
// la de 1600 px (Lighthouse mobile de /mi-prius).
const HERO_SRC = '/images/prius-home-desktop.webp'
const HERO_SRCSET =
  '/images/prius-home-640.webp 640w, /images/prius-home-960.webp 960w, /images/prius-home-1280.webp 1280w, /images/prius-home-desktop.webp 1600w'
const HERO_SIZES = '100vw'

/**
 * Foto de Google dentro del círculo; si no hay o falla, las iniciales sobre el
 * degradé. `div` como en Bolt (en .guest-row y .popover-user los `span` llevan
 * otro estilo); `span` solo dentro del botón de la pill.
 */
export function AvatarCuenta({ sesion, cuenta, clase = '', enLinea = false }) {
  const src = avatarDe(sesion)
  const [fallo, setFallo] = useState(null)
  const Etiqueta = enLinea ? 'span' : 'div'
  return (
    <Etiqueta className={`avatar ${clase}`.trim()} aria-hidden="true">
      {src && fallo !== src ? (
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFallo(src)} />
      ) : (
        iniciales(cuenta, sesion)
      )}
    </Etiqueta>
  )
}

/**
 * Header (Navbar) + hero (foto del balneario y capas de sombra; sin los orbes
 * dorados de Bolt) + contenido + footer.
 * `titulo` puede traer <br /> y <em> (la segunda línea en dorado). Sin
 * `titulo` no hay hero (/reservar): el header va sólido y deja su lugar.
 * `heroBajo`: un hero más bajo. `pantalla`: /reservar, la página exacta al
 * alto de la pantalla (100dvh, nunca scrollea; sin footer; en mobile y en
 * pantallas bajas, sin header). `ancho`: el contenido hasta 1440px (el
 * plano). `fondo`: la foto del hero como fondo de toda la página, también
 * detrás del header.
 * El header elige su color con `data-theme`: oscuro sobre el hero y la foto,
 * claro sobre el contenido.
 * `fotoPrioritaria`: la foto del hero con fetchpriority="high" (es el LCP).
 * En Mi Prius solo la entrada la pide; las pestañas la cargan normal.
 * `miPrius`: Mi Prius y todas sus secciones: en el celular, el mismo header y
 * hero compactos ("Hero compacto" en mi-prius.css), y sin RESERVÁ en el header.
 * `entrada`: /mi-prius (el QR de las carpas). En el celular, todo en una sola
 * pantalla sin scroll: ver "Entrada en una pantalla" en mi-prius.css.
 */
export default function ShellCuenta({
  eyebrow,
  titulo,
  bajada,
  heroBajo = false,
  pantalla = false,
  ancho = false,
  fondo = false,
  fotoPrioritaria = true,
  miPrius = false,
  entrada = false,
  children,
}) {
  const clases = ['prius-account', 'app-shell', pantalla && 'rv-pantalla', ancho && 'rv-ancho', miPrius && 'mp-compacto', entrada && 'mp-entrada'].filter(Boolean).join(' ')
  return (
    <>
      <Navbar solido={!titulo} ocultarEnCompacto={pantalla} forzarOscuro={pantalla} bajo={miPrius} sinReserva={miPrius} />
      <div className={clases}>
        <main id="inicio" data-theme={fondo ? 'dark' : 'light'}>
          {!titulo && <div className="shell-lugar-navbar" aria-hidden="true" />}
          {fondo && (
            <div className="rv-fondo" aria-hidden="true">
              <img className="hero-photo" src="/images/prius-home-desktop.webp" alt="" decoding="async" fetchPriority="high" />
              <div className="hero-shade" />
            </div>
          )}
          {titulo && (
            <section className={`hero-account${heroBajo ? ' hero-bajo' : ''}`} data-theme="dark">
              {/* Foto del hero de la landing (decorativa) + capas de sombra en el
                  ink de la landing: lateral para leer el texto, vertical para el
                  fade. Orden: foto → capas → texto. */}
              <img
                className="hero-photo"
                src={HERO_SRC}
                srcSet={HERO_SRCSET}
                sizes={HERO_SIZES}
                alt=""
                aria-hidden="true"
                decoding="async"
                fetchPriority={fotoPrioritaria ? 'high' : 'auto'}
              />
              <div className="hero-shade" aria-hidden="true" />
              <div className="hero-inner">
                <div className="eyebrow">
                  <span /> {eyebrow}
                </div>
                <h1>{titulo}</h1>
                {bajada && <p>{bajada}</p>}
              </div>
            </section>
          )}
          <section className="account-content">{children}</section>
        </main>
        <footer className="account-footer">
          <span>PRIUS · PLAYA GRANDE</span>
          <span>Viví el verano a tu manera.</span>
        </footer>
      </div>
    </>
  )
}
