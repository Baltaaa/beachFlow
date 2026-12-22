import { useEffect } from 'react'

/** Cambia document.title mientras el componente está montado. */
export function useTituloDocumento(titulo) {
  useEffect(() => {
    const anterior = document.title
    document.title = titulo
    return () => {
      document.title = anterior
    }
  }, [titulo])
}
