// Marca de cada local (presentación, no datos de negocio): logo y colores.
// La base manda (locales.tema); esto es el respaldo del front para lo que
// todavía no está cargado allá (Mercado Playa tiene tema = {}).
//
// `mono`: el SVG usa fill="currentColor" y se pinta por CSS (máscara), así toma
// la tinta del local. `proporcion`: ancho / alto del viewBox (la máscara
// necesita un ancho explícito).
// Los dos logos son provisorios hasta que cada local pase su original en
// vector (ver docs/pendientes.md).
export const MARCA_LOCAL = {
  laboyita: {
    logo: '/brand/laboyita/logo.svg',
    mono: true,
    proporcion: 1799 / 994,
    fondo: '#FBEFE2',
    tinta: '#114542',
  },
  mercadoplaya: {
    logo: '/brand/mercadoplaya/logo-mono.svg',
    mono: true,
    proporcion: 852 / 1521,
    fondo: '#A9D8EA',
    tinta: '#620B1E',
  },
}

/** Tema del local: lo de la base, y lo que falte del respaldo de arriba. */
export function temaLocal(local, id = local?.id) {
  const marca = MARCA_LOCAL[id] ?? {}
  const tema = local?.tema ?? {}
  const mismoLogo = !tema.logo || tema.logo === marca.logo
  return {
    ...tema,
    fondo: tema.fondo || marca.fondo || null,
    tinta: tema.tinta || marca.tinta || null,
    logo: tema.logo || marca.logo || null,
    // Un logo distinto cargado en la base se muestra como imagen común.
    mono: mismoLogo ? !!marca.mono : false,
    proporcion: mismoLogo ? marca.proporcion || 0 : 0,
  }
}
