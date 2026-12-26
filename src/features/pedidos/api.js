// Lecturas y RPC de pedidos a locales (priusApp, migración
// mi_prius_locales_carta_pedidos). beachFlow solo lee: carta y locales son
// públicos (RLS select para anon); el pedido se crea SOLO con
// crear_pedido_local(), que calcula precios y total en el servidor.
import { supabase } from '../../lib/supabase'
import { RANGOS_DEFAULT } from './unidades'

const COLUMNAS_LOCAL = 'id,nombre,prefijo,activo,recibe_por,whatsapp,abre,cierra,mensaje_cerrado,formas_pago,tema,orden'

export async function obtenerLocales() {
  if (!supabase) throw new Error('sin_supabase')
  const { data, error } = await supabase.from('locales').select(COLUMNAS_LOCAL).order('orden')
  if (error) throw error
  return data ?? []
}

export async function obtenerCarta(localId) {
  if (!supabase) throw new Error('sin_supabase')
  const [local, categorias, items] = await Promise.all([
    supabase.from('locales').select(COLUMNAS_LOCAL).eq('id', localId).maybeSingle(),
    supabase.from('menu_categorias').select('id,nombre,orden').eq('local_id', localId).eq('activa', true).order('orden').order('nombre'),
    supabase
      .from('menu_items')
      .select('id,categoria_id,nombre,descripcion,precio,disponible,alcohol,orden')
      .eq('local_id', localId)
      .order('orden')
      .order('nombre'),
  ])
  for (const r of [local, categorias, items]) if (r.error) throw r.error
  if (!local.data) return null
  const activas = new Set((categorias.data ?? []).map((c) => c.id))
  return {
    local: local.data,
    categorias: categorias.data ?? [],
    items: (items.data ?? []).filter((i) => activas.has(i.categoria_id)),
  }
}

export async function obtenerRangos() {
  if (!supabase) return RANGOS_DEFAULT
  const { data, error } = await supabase.rpc('rangos_unidades')
  if (error || !Array.isArray(data) || data.length === 0) return RANGOS_DEFAULT
  return { ...RANGOS_DEFAULT, ...Object.fromEntries(data.map((r) => [r.tipo, r.maximo])) }
}

/**
 * crear_pedido_local(). Devuelve:
 *   { tipo: 'ok', pedido }            — {codigo, numero, total, unidad_label, items, recibe_por, whatsapp, ...}
 *                                       (con recibe_por 'pantalla', whatsapp viene null)
 *   { tipo: 'negocio', error, mensaje, item } — {ok:false} de la RPC, p. ej. PANTALLA_DESCONECTADA (no se abre WhatsApp)
 *   { tipo: 'red' }                   — no llegó al servidor (por WhatsApp se abre igual, sin código)
 * Qué hacer con cada una: resolverEnvio() en envio.js.
 *   { tipo: 'error' }                 — el servidor respondió con un error inesperado
 */
export async function crearPedidoLocal({ local, unidad, nombre, apellido, items, formaPago, nota }) {
  if (!supabase) return { tipo: 'red' }
  try {
    const { data, error } = await supabase.rpc('crear_pedido_local', {
      p_local: local,
      p_unidad_tipo: unidad.tipo,
      p_unidad_numero: Number(unidad.numero),
      p_nombre: nombre,
      p_apellido: apellido,
      p_items: items.map((i) => ({ id: i.id, cantidad: i.cantidad })),
      p_forma_pago: formaPago,
      p_nota: nota || null,
    })
    if (error) {
      // supabase-js devuelve los fallos de fetch como error sin `code` de
      // PostgREST/Postgres; con `code` el servidor sí respondió.
      return error.code ? { tipo: 'error' } : { tipo: 'red' }
    }
    if (data?.ok) return { tipo: 'ok', pedido: data }
    return { tipo: 'negocio', error: data?.error ?? 'ERROR', mensaje: data?.mensaje ?? null, item: data?.item ?? null }
  } catch {
    return { tipo: 'red' }
  }
}

/** Pedidos de ESTA cuenta (RLS: user_id = auth.uid()). */
export async function obtenerMisPedidos(userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('pedidos_locales')
    .select('id,numero,codigo,local_id,unidad_label,total,estado,created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30)
  if (error) throw error
  return data ?? []
}
