# Pendientes (no bloquean el deploy)

## Logos de los locales: provisorios

Los dos logos son **provisorios** hasta que cada local pase su original en vector (SVG o PDF):

| Local | Archivo | De dónde sale |
|---|---|---|
| La Boyita | `public/brand/laboyita/logo.svg` | Vectorizado de la carta impresa. Usa `fill="currentColor"` y se pinta por CSS con la tinta del local (`#114542`). |
| Mercado Playa | `public/brand/mercadoplaya/logo.svg` (letras bordó sobre el recuadro celeste) y `logo-mono.svg` (solo letras, `currentColor`) | Generado con `scripts/logos/vectorizar-mercado.py` a partir de la foto de su bolsa (`mercado-bolsa-logo.jpg`). |

Cuando llegue el original:
1. Reemplazar el archivo, manteniendo el nombre.
2. Si es monocromo, dejarle `fill="currentColor"`.
3. Actualizar `proporcion` (ancho / alto del `viewBox`) en `src/features/pedidos/marcaLocal.js`. El test `marcaLocal.test.js` avisa si no coincide.

## Mercado Playa

- **Firma de socios:** "Mercado Playa · Prius + Barrabrava" está oculta (`MOSTRAR_FIRMA_SOCIOS = false` en `src/components/landing/datosMercado.js`).
- **Colores en la base:** `locales.tema` de `mercadoplaya` está vacío; el front usa el respaldo de `marcaLocal.js` (celeste `#A9D8EA`, bordó `#620B1E`). Se puede cargar en la base cuando se active el local.

## Cartas de los locales

- **QR de mesas del café:** definir si el checkout pide "Mesa N" en lugar de carpa/sombrilla (requiere cambio en `crear_pedido_local`). Hoy la carta se abre igual desde el QR de las mesas, pero el pedido sigue pidiendo carpa o sombrilla.
- **La Boyita en Servicios → Gastronomía:** sin foto propia, se muestra el logo sobre su verde. Cuando haya una foto del café, reemplazar el `tile` por la foto en `src/components/landing/Services.jsx`.
