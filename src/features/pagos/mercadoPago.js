// Pago real con Mercado Pago: solo el esqueleto. Todavía no se implementa.
//
// El cobro real necesita backend (Edge Function que crea la reserva
// preconfirmada y la orden de pago, y webhook que valida la firma y registra
// el pago en Caja), y el backend es de priusApp. El plan completo está en
// docs/pagos-mercadopago.md. Cuando exista, esto implementa la misma interfaz
// que simulador.js y las pantallas no cambian.
//
// Sin SDK, sin claves y sin llamadas de red acá hasta entonces.

export function iniciarPago() {
  return Promise.reject(new Error('no_implementado'))
}

export function estadoInterno() {
  throw new Error('no_implementado')
}
