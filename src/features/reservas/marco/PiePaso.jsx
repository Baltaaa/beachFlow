import { createPortal } from 'react-dom'
import { useNodoPie } from './contextoMarco'

// Pie fijo del marco (64px, `pieRef` de MarcoPlanoClaro). Lugar declara ahí
// el resumen y los botones y se dibujan en el footer por portal.
// `izquierda`: el resumen de la selección; `centro`: texto que solo entra en
// desktop; `derecha`: "Elegí por mí" y "Continuar".
export default function PiePaso({ izquierda = null, centro = null, derecha = null }) {
  const nodo = useNodoPie()
  const contenido = (
    <div className="w-full flex items-center justify-between gap-2 md:gap-3">
      <div className="flex-1 min-w-0 flex items-center justify-start">{izquierda}</div>
      {centro && (
        <div className="hidden md:block min-w-0 text-[13px] leading-[18px] font-semibold text-black truncate">
          {centro}
        </div>
      )}
      {/* Los botones se quedan con su ancho; el resumen de la izquierda toma
          el resto (antes era mitad y mitad y en 375px cortaba el resumen). */}
      <div className="shrink-0 flex items-center justify-end">{derecha}</div>
    </div>
  )
  // El nodo del footer existe desde el primer commit del marco (ref callback):
  // antes de eso no hay dónde dibujar.
  if (!nodo) return null
  return createPortal(contenido, nodo)
}
