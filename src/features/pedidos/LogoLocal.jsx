import { useEffect, useState } from 'react'
import { temaLocal } from './marcaLocal'

// ¿El archivo existe? Cloudflare responde index.html (200) a un archivo que no
// está: decode() falla y se toma como que no hay logo. Una prueba por URL.
const pruebas = new Map()

function probar(url) {
  if (!pruebas.has(url)) {
    pruebas.set(
      url,
      new Promise((resolver) => {
        const img = new Image()
        img.onload = () => img.decode().then(() => resolver(true), () => resolver(false))
        img.onerror = () => resolver(false)
        img.src = url
      }),
    )
  }
  return pruebas.get(url)
}

const resultados = new Map()

/**
 * Logo de un local con alto fijo y ancho automático (nunca se estira ni se
 * recorta). Los SVG monocromos se pintan con el color del texto (`color` del
 * contenedor) usando una máscara. Sin archivo, `reemplazo`. `alt`: el texto
 * alternativo (default "Logo de <nombre>"; en el h1 de la carta, el nombre).
 */
export default function LogoLocal({ local, id = local?.id, alto, className = '', reemplazo = null, alt: altPropio }) {
  const tema = temaLocal(local, id)
  const src = tema.logo
  const [existe, setExiste] = useState(() => (src ? resultados.get(src) : false))

  useEffect(() => {
    if (!src) return
    let vivo = true
    probar(src).then((ok) => {
      resultados.set(src, ok)
      if (vivo) setExiste(ok)
    })
    return () => {
      vivo = false
    }
  }, [src])

  if (!src || existe === false) return reemplazo
  const nombre = local?.nombre ?? ''
  const alt = altPropio ?? (nombre ? `Logo de ${nombre}` : 'Logo del local')

  if (tema.mono && tema.proporcion) {
    const mascara = `url("${src}") center / contain no-repeat`
    return (
      <span
        role="img"
        aria-label={alt}
        className={`logo-local ${className}`.trim()}
        data-logo-local={id}
        style={{
          display: 'inline-block',
          height: alto,
          width: alto ? alto * tema.proporcion : undefined,
          aspectRatio: tema.proporcion,
          flexShrink: 0,
          backgroundColor: 'currentColor',
          WebkitMask: mascara,
          mask: mascara,
          // Mientras se confirma que el archivo existe, el lugar ya está reservado.
          visibility: existe ? 'visible' : 'hidden',
        }}
      />
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      className={`logo-local ${className}`.trim()}
      data-logo-local={id}
      style={{ height: alto, width: 'auto', objectFit: 'contain', flexShrink: 0, visibility: existe ? 'visible' : 'hidden' }}
    />
  )
}
