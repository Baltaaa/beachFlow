// Interruptor de las reservas online del lado de la web (VITE_RESERVAS_ONLINE,
// resuelto en el build: ver resolverFlags.js). Producción (main) sale con 'off'.
//
// Con 'off' la web reserva como antes de /reservar: todos los "Reservá" van al
// cotizador (/#contacto), "Carpas & Sombrillas" manda el lead a n8n como las
// otras opciones y /reservar* muestra "pausadas" (noindex). Mi Prius sigue
// andando. No es config_reservas_publicas.activo (la base la comparte el
// preview): las dos tienen que estar prendidas para reservar online.
export const RESERVAS_ONLINE = import.meta.env.VITE_RESERVAS_ONLINE !== 'off'

/** A dónde lleva un "Reservá": /reservar, o el cotizador con las reservas online apagadas. */
export const RUTA_RESERVAR = RESERVAS_ONLINE ? '/reservar' : '/#contacto'
