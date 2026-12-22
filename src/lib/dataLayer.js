// Eventos para Google Tag Manager / Analytics. Si la página no tiene
// dataLayer (hoy no hay GTM), es un no-op. Nunca datos personales.
export function eventoDataLayer(evento, datos = {}) {
  try {
    window.dataLayer?.push({ event: evento, ...datos })
  } catch {
    // sin dataLayer o bloqueado: no pasa nada
  }
}
