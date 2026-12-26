// Interruptores de la web resueltos en el build (vite.config.js), sin pasos a
// mano en Cloudflare Pages. `rama` es CF_PAGES_BRANCH, la variable que
// Cloudflare define en cada build; local y CI no la tienen.
//
// VITE_RESERVAS_ONLINE ('on' | 'off'):
//   - cargada a mano: gana esa;
//   - si no: 'off' en la rama main (producción), 'on' en cualquier otra rama
//     de Cloudflare (preview) y 'on' sin Cloudflare (local y CI: los tests
//     del flujo siguen andando).
//
// VITE_PAGO_ONLINE_MODO ('off' | 'simulado' | 'mercadopago'):
//   - cargada a mano: gana esa;
//   - si no: 'off' en main, 'simulado' en cualquier otra rama de Cloudflare
//     y 'off' sin Cloudflare (como siempre);
//   - con las reservas online apagadas, siempre 'off' (no hay qué pagar).
//
// Función pura: la usa vite.config.js (Node) y tiene tests (resolverFlags.test.js).

const limpio = (valor) => {
  const v = String(valor ?? '').trim().toLowerCase()
  return v === '' ? null : v
}

export function resolverFlags({ reservasManual, pagoManual, rama } = {}) {
  const ramaCloudflare = limpio(rama)
  const esProduccion = ramaCloudflare === 'main'

  const reservasCargada = limpio(reservasManual)
  const reservas = reservasCargada === 'on' || reservasCargada === 'off' ? reservasCargada : ramaCloudflare ? (esProduccion ? 'off' : 'on') : 'on'

  const pagoCargado = limpio(pagoManual)
  let pago = pagoCargado ?? (ramaCloudflare && !esProduccion ? 'simulado' : 'off')
  if (reservas === 'off') pago = 'off'

  return { reservas, pago }
}
