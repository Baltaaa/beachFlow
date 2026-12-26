import { useEffect, useState } from 'react'

// Logo de Mercado Playa: el archivo oficial si está en public/brand/mercadoplaya/
// (logo.svg o logo.png ≥ 1000 px; NO se recrea ni se baja de Instagram).
// Mientras no esté, el texto "MERCADO PLAYA." en Space Grotesk bordó.
const CANDIDATOS = ['/brand/mercadoplaya/logo.svg', '/brand/mercadoplaya/logo.png']
let logoEncontrado // undefined: sin probar · null: no hay · string: url

function probar(url) {
  return new Promise((resolver) => {
    const img = new Image()
    // Cloudflare responde index.html (200) a un archivo que no existe: decode()
    // falla y se toma como "no hay logo".
    img.onload = () => img.decode().then(() => resolver(img.naturalWidth > 0 ? url : null), () => resolver(null))
    img.onerror = () => resolver(null)
    img.src = url
  })
}

async function buscarLogo() {
  if (logoEncontrado !== undefined) return logoEncontrado
  for (const url of CANDIDATOS) {
    if (await probar(url)) return (logoEncontrado = url)
  }
  return (logoEncontrado = null)
}

/**
 * `variante`: 'titulo' (tarjeta grande de la landing) o 'icono' (tarjeta de
 * Mi Prius). Sin archivo: el texto (`texto`) o, en 'icono', `reemplazo`.
 */
export default function LogoMercado({ className = '', variante = 'titulo', texto = 'Mercado Playa', alt = 'Mercado Playa', reemplazo = null }) {
  const [src, setSrc] = useState(logoEncontrado ?? null)
  useEffect(() => {
    let vivo = true
    buscarLogo().then((url) => vivo && setSrc(url))
    return () => {
      vivo = false
    }
  }, [])
  if (src) {
    return <img src={src} alt={alt} className={className} data-logo-mercado="archivo" />
  }
  if (variante === 'icono') return reemplazo
  return (
    <span className={className} data-logo-mercado="texto">
      {texto}
      <span aria-hidden="true">.</span>
    </span>
  )
}
