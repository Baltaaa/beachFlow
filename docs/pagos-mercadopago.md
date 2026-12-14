# Pago online con Mercado Pago: de la simulación al cobro real

**Para:** Balta, y quien implemente el backend en priusApp y el front en beachFlow.
**Estado (12/2026):** hay un **simulador** en `/reservar` detrás de
`VITE_PAGO_ONLINE_MODO=simulado`, que no cobra ni guarda nada. Este documento
es el plan para el cobro real. **No está implementado.**

## 1. Lo que ya existe y no cambia

- `src/features/pagos/proveedorPagos.js` elige la implementación según
  `VITE_PAGO_ONLINE_MODO` (`off` | `simulado` | `mercadopago`) y expone una
  sola interfaz:
  - `iniciarPago({ monto, concepto, referencia, medio, cuotas, escenario })`
    devuelve `{ id, estado, detalle }`.
  - `estadoInterno(respuesta)` devuelve `'aprobado' | 'pendiente' | 'rechazado'`.
- `simulador.js` la implementa en memoria. `mercadoPago.js` es el esqueleto
  que hoy tira `no_implementado`.
- Las pantallas (`/reservar/confirmar` → `/reservar/pago` → resultado) no
  dependen de la implementación. Para el cobro real se implementa
  `mercadoPago.js` y se quitan las piezas propias de la simulación: el chip,
  la franja y la elección del escenario.

## 2. Reparto del trabajo

| Dónde | Qué |
|---|---|
| **priusApp (backend)** | Credenciales en secrets, Edge Function que crea la reserva y el pago, webhook, registro en Caja, flag de activación. |
| **beachFlow (front)** | `mercadoPago.js`, la Public Key como variable de entorno, las pantallas de resultado reales y los textos. |

beachFlow nunca migra la base ni despliega Edge Functions: el schema, RLS y
las funciones son de priusApp (ver CLAUDE.md).

## 3. Credenciales

- **Public Key**: va en el front, como `VITE_MP_PUBLIC_KEY` (es pública por
  diseño). Solo hace falta si se usa el formulario de tarjeta embebido.
- **Access Token** y **clave secreta de webhooks**: solo en los **secrets
  de Supabase** de priusApp (`supabase secrets set`). Nunca en el repo, nunca
  en el front, nunca en una variable `VITE_*`.
- Credenciales de **prueba** para el preview y de **producción** para
  producción, cada una en su entorno.

## 4. Qué integración usar

Hay dos caminos. La recomendación es **Orders**, salvo que se priorice salir
rápido.

| | **API de Orders** (Checkout API) | **Checkout Pro** |
|---|---|---|
| Qué es | La API que la documentación de Mercado Pago recomienda hoy para integraciones nuevas. El pago se crea desde nuestro servidor y el cliente no sale del sitio. | El cliente va a la página de pago de Mercado Pago (redirect) y vuelve con el resultado. |
| Pantallas | Las nuestras: medio, cuotas y resultado, como en el simulador. | Las de Mercado Pago; nosotros solo mostramos el resultado. |
| Datos de tarjeta | Se tokenizan en el navegador con la Public Key (SDK de Mercado Pago o Card Payment Brick): nunca pasan por nuestro servidor. | No los tocamos. |
| Trabajo | Más: tokenización, cuotas y estados en nuestra UI. | Menos: crear la "preferencia" y procesar la vuelta. |
| Encaja con el simulador | Directo: es el mismo recorrido. | Parcial: el paso de medio y resultado lo hace Mercado Pago. |

En los dos casos el resultado **definitivo** llega por **webhook**. La vuelta
del navegador (o la respuesta inmediata) sirve para mostrar algo enseguida,
nunca para dar el pago por bueno.

## 5. Edge Function de priusApp: `crear-pago-mp` (nombre tentativo)

Recibe lo mismo que `crear-reserva-publica` (tipo de alquiler, fechas,
personas, unidades, Turnstile, sesión) más el medio elegido. Del lado del
servidor:

1. Valida como hoy: sesión, Turnstile, disponibilidad, límites y tarifa.
2. **Calcula el precio en el servidor**, como hoy. El cliente nunca manda montos.
3. Crea la **reserva preconfirmada**, con un `vence_at` corto (para que un
   pago abandonado libere el lugar).
4. Crea la orden en Mercado Pago (o la preferencia, en Checkout Pro) con
   `external_reference` = **código de la reserva** (`PRIUS-XXXXXX`), el monto y
   la URL del webhook.
5. Devuelve al front lo que necesita para seguir: el id de la orden y su
   estado (o la URL de Checkout Pro).

## 6. Webhook de priusApp: `webhook-mp` (nombre tentativo)

1. **Valida la firma** antes de nada:
   - El header `x-signature` trae `ts=…,v1=…`; además llega `x-request-id`.
   - Se arma el manifiesto `id:{data.id};request-id:{x-request-id};ts:{ts};`,
     con `data.id` tomado de la query de la notificación.
   - Se firma con **HMAC-SHA256** y la clave secreta del webhook, y se compara
     con `v1` en tiempo constante. Si no coincide: 401 y no se toca nada.
2. **Responde rápido** (200), sin esperar el resto del proceso.
3. **Consulta el estado real** de la orden o el pago en la API de Mercado Pago
   con el Access Token. El cuerpo del aviso nunca se usa como verdad.
4. **Es idempotente:** el mismo aviso puede llegar más de una vez y fuera de
   orden. Hay que guardar el id del pago y su último estado, y no repetir
   efectos (por ejemplo, con una restricción única por id de pago en Caja).
5. Con **pago aprobado**:
   - Registra el pago en **Caja**, con el medio y el id de Mercado Pago.
   - Saca la reserva de preconfirmada: queda **confirmada**.
   - Dispara el Broadcast **`disponibilidad`** (con el trigger de siempre).
6. Con **rechazado o vencido**: la reserva preconfirmada vence como hoy (por
   `vence_at`) y el lugar se libera.

## 7. Front (beachFlow)

- `mercadoPago.js` implementa la misma interfaz: `iniciarPago` llama a
  `crear-pago-mp` (y, con Orders, tokeniza la tarjeta antes) y
  `estadoInterno` mapea `status` / `status_detail` igual que el simulador.
- El resultado definitivo se lee del servidor (la reserva en `mi_cuenta()` o
  `consultar-reserva`), que es lo que actualiza el webhook.
- Las pantallas no cambian. Salen el chip "SIMULACIÓN", la franja y el paso
  de escenario.
- **Textos:** solo con un pago real **aprobado** se puede decir
  "confirmada". Mientras tanto siguen las reglas de `mensajes.js`: nunca
  "confirmada", "garantizada" ni "asegurada" para algo sin pagar.

## 8. Pruebas

- **Usuarios de prueba** de Mercado Pago (vendedor y comprador) y
  credenciales de prueba.
- **Tarjetas de prueba** de la documentación. El **nombre del titular** define
  el resultado, con los mismos códigos que el simulador:

  | Código | Estado | Detalle |
  |---|---|---|
  | APRO | `approved` | `accredited` |
  | CONT | `in_process` | `pending_contingency` |
  | OTHE | `rejected` | `cc_rejected_other_reason` |
  | FUND | `rejected` | `cc_rejected_insufficient_amount` |
  | SECU | `rejected` | `cc_rejected_bad_filled_security_code` |
  | CALL | `rejected` | `cc_rejected_call_for_authorize` |

- **Webhook:** firma válida, firma inválida (401), el mismo aviso dos veces y
  avisos fuera de orden.
- **De punta a punta en el preview**, con reservas marcadas `E2E TEST` y
  limpieza posterior desde priusApp. El preview usa la misma base que el CRM.

## 9. Activación

- Un flag en `config_reservas_publicas` (de priusApp), por ejemplo
  `pago_online_activo boolean`, para prender o apagar el pago online **sin
  redeploy**.
- En el front: `VITE_PAGO_ONLINE_MODO=mercadopago` **y** el flag en `true`.
  Si cualquiera de los dos falta, la opción no aparece.
- Orden sugerido:
  1. Backend en el preview, con credenciales de prueba.
  2. Front en el preview, contra ese backend.
  3. Prueba real con usuarios de prueba.
  4. Credenciales de producción y el flag en producción.
