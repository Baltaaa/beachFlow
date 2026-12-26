import { useCallback, useEffect, useState } from 'react'
import { guardarCache, leerCache } from './cacheLocal'
import { obtenerCarta, obtenerLocales, obtenerMisPedidos, obtenerRangos } from './api'
import { RANGOS_DEFAULT } from './unidades'

const CLAVE_LOCALES = 'prius_locales_v1'
const CLAVE_RANGOS = 'prius_rangos_unidades_v1'
const claveCarta = (localId) => `prius_carta_v1_${localId}`

// Locales: UNA consulta por carga de página, compartida por la landing
// (sección Mercado Playa) y Mi Prius. Se muestra lo cacheado al instante.
let localesEnMemoria = null
let pedidoLocales = null
function cargarLocales() {
  if (!pedidoLocales) {
    pedidoLocales = obtenerLocales().then((data) => {
      localesEnMemoria = data
      guardarCache(CLAVE_LOCALES, data)
      return data
    })
    pedidoLocales.catch(() => {
      pedidoLocales = null // un error no queda pegado: el próximo componente reintenta
    })
  }
  return pedidoLocales
}

/** Locales (stale-while-revalidate, una sola consulta compartida). */
export function useLocales() {
  const [locales, setLocales] = useState(() => localesEnMemoria ?? leerCache(CLAVE_LOCALES))
  const [error, setError] = useState(null)
  useEffect(() => {
    let vivo = true
    cargarLocales()
      .then((data) => vivo && setLocales(data))
      .catch((err) => vivo && setError(err))
    return () => {
      vivo = false
    }
  }, [])
  return { locales, cargando: locales === null && !error, error }
}

/** Carta de un local: { local, categorias, items } (stale-while-revalidate). */
export function useCarta(localId) {
  const [carta, setCarta] = useState(() => leerCache(claveCarta(localId)))
  const [estado, setEstado] = useState(carta ? 'lista' : 'cargando')
  useEffect(() => {
    let vivo = true
    obtenerCarta(localId)
      .then((data) => {
        if (!vivo) return
        if (!data) {
          setCarta(null)
          setEstado('no_existe')
          return
        }
        setCarta(data)
        setEstado('lista')
        guardarCache(claveCarta(localId), data)
      })
      .catch(() => vivo && setEstado((e) => (e === 'lista' ? 'lista' : 'error')))
    return () => {
      vivo = false
    }
  }, [localId])
  return { carta, estado }
}

let rangosEnMemoria = null
/** Máximo de carpas y sombrillas (rangos_unidades()). */
export function useRangosUnidades() {
  const [rangos, setRangos] = useState(() => rangosEnMemoria ?? leerCache(CLAVE_RANGOS) ?? RANGOS_DEFAULT)
  useEffect(() => {
    if (rangosEnMemoria) return
    let vivo = true
    obtenerRangos().then((r) => {
      rangosEnMemoria = r
      guardarCache(CLAVE_RANGOS, r)
      if (vivo) setRangos(r)
    })
    return () => {
      vivo = false
    }
  }, [])
  return rangos
}

/** Pedidos de la cuenta con sesión. */
export function useMisPedidos(userId) {
  const [estado, setEstado] = useState({ pedidos: null, error: false })
  const [vuelta, setVuelta] = useState(0)
  useEffect(() => {
    if (!userId) return
    let vivo = true
    obtenerMisPedidos(userId)
      .then((pedidos) => vivo && setEstado({ pedidos, error: false }))
      .catch(() => vivo && setEstado((e) => ({ ...e, error: true })))
    return () => {
      vivo = false
    }
  }, [userId, vuelta])
  const recargar = useCallback(() => setVuelta((v) => v + 1), [])
  return { pedidos: estado.pedidos, error: estado.error, recargar }
}
