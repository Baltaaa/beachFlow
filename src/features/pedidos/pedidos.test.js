import { describe, expect, it } from 'vitest'
import { estadoLocal, horaArgentina, textoEstadoLocal } from './horario'
import { precio, precioTexto } from './formato'
import { armarMensajePedido, urlWhatsapp } from './mensaje'
import { cambiarCantidad, cantidadItems, lineasCarrito, totalLineas, MAX_POR_ITEM } from './carrito'
import { errorUnidad, etiquetaUnidad } from './unidades'
import { nombreDeGoogle, precargaPedido, unidadGuardadaDeHoy } from './datosPedido'
import { ERROR_RED_PANTALLA, recibePorPantalla, resolverEnvio, textoBotonEnviar } from './envio'

// 15:30 en Argentina (UTC-3) = 18:30 UTC.
const A_LAS = (hhmm) => new Date(`2026-12-22T${hhmm}:00-03:00`)
const LOCAL = { id: 'laboyita', nombre: 'La Boyita Café', activo: true, whatsapp: '5492230000000', abre: null, cierra: null }

describe('horario del local', () => {
  it('hora de Argentina', () => {
    expect(horaArgentina(A_LAS('15:30'))).toBe('15:30')
    expect(horaArgentina(A_LAS('00:05'))).toBe('00:05')
  })
  it('recibe por pantalla: no necesita WhatsApp (misma regla que la RPC)', () => {
    expect(estadoLocal({ ...LOCAL, whatsapp: null, recibe_por: 'pantalla' }).estado).toBe('abierto')
    expect(estadoLocal({ ...LOCAL, whatsapp: null, recibe_por: 'whatsapp' }).estado).toBe('proximamente')
    expect(estadoLocal({ ...LOCAL, activo: false, whatsapp: null, recibe_por: 'pantalla' }).estado).toBe('proximamente')
  })
  it('inactivo o sin WhatsApp → próximamente', () => {
    expect(estadoLocal({ ...LOCAL, activo: false }).estado).toBe('proximamente')
    expect(estadoLocal({ ...LOCAL, whatsapp: null }).estado).toBe('proximamente')
    expect(textoEstadoLocal(estadoLocal(null))).toBe('Próximamente')
  })
  it('sin horario → abierto', () => {
    expect(estadoLocal(LOCAL).estado).toBe('abierto')
  })
  it('horario normal', () => {
    const l = { ...LOCAL, abre: '09:00:00', cierra: '20:00:00' }
    expect(estadoLocal(l, A_LAS('08:59')).estado).toBe('cerrado')
    expect(textoEstadoLocal(estadoLocal(l, A_LAS('08:59')))).toBe('Abre a las 9:00')
    expect(estadoLocal(l, A_LAS('09:00')).estado).toBe('abierto')
    expect(estadoLocal(l, A_LAS('20:00')).estado).toBe('cerrado')
  })
  it('cierre después de medianoche', () => {
    const l = { ...LOCAL, abre: '20:00', cierra: '02:00' }
    expect(estadoLocal(l, A_LAS('23:00')).estado).toBe('abierto')
    expect(estadoLocal(l, A_LAS('01:59')).estado).toBe('abierto')
    expect(estadoLocal(l, A_LAS('02:00')).estado).toBe('cerrado')
    expect(estadoLocal(l, A_LAS('15:00')).estado).toBe('cerrado')
  })
})

describe('precios', () => {
  it('formato es-AR sin decimales', () => {
    expect(precioTexto(7000)).toBe('$ 7.000')
    expect(precioTexto(14500)).toBe('$ 14.500')
    expect(precio(7000)).toMatch(/^\$\s7\.000$/)
  })
})

describe('mensaje de WhatsApp', () => {
  const base = {
    local: LOCAL,
    codigo: 'B-0427',
    unidadLabel: 'Carpa 107',
    nombre: 'Juan',
    apellido: 'Pérez',
    items: [
      { nombre: 'Café con leche', cantidad: 2, subtotal: 7000 },
      { nombre: 'Tostado de jamón y queso', cantidad: 1, subtotal: 7500 },
    ],
    total: 14500,
    formaPago: 'efectivo',
  }
  it('formato exacto, con nota', () => {
    expect(armarMensajePedido({ ...base, nota: 'uno sin azúcar' })).toBe(
      [
        '*PEDIDO LA BOYITA* · #B-0427',
        '*CARPA 107*',
        'Juan Pérez',
        '',
        '2 x Café con leche — $ 7.000',
        '1 x Tostado de jamón y queso — $ 7.500',
        '',
        '*Total: $ 14.500*',
        'Pago: Efectivo',
        'Nota: uno sin azúcar',
        '',
        'Enviado desde priusplayagrande.com.ar',
      ].join('\n'),
    )
  })
  it('sin nota no va la línea; sin código (error de red) no va "· #"', () => {
    const m = armarMensajePedido({ ...base, codigo: null, nota: '  ' })
    expect(m.split('\n')[0]).toBe('*PEDIDO LA BOYITA*')
    expect(m).not.toContain('Nota:')
    expect(m.split('\n').slice(-3)).toEqual(['Pago: Efectivo', '', 'Enviado desde priusplayagrande.com.ar'])
  })
  it('forma de pago legible', () => {
    expect(armarMensajePedido({ ...base, formaPago: 'mercadopago' })).toContain('Pago: Mercado Pago')
  })
  it('url de wa.me con el texto codificado', () => {
    expect(urlWhatsapp('5492230000000', 'a b\n#')).toBe('https://wa.me/5492230000000?text=a%20b%0A%23')
  })
})

describe('envío del pedido según recibe_por', () => {
  const LOCAL_WA = { ...LOCAL, recibe_por: 'whatsapp' }
  const LOCAL_PANTALLA = { ...LOCAL, whatsapp: null, recibe_por: 'pantalla' }
  const items = [
    { id: 'a1', nombre: 'Café con leche', precio: 3500, cantidad: 2, subtotal: 7000 },
    { id: 'a2', nombre: 'Tostado de jamón y queso', precio: 7500, cantidad: 1, subtotal: 7500 },
  ]
  const pedidoArmado = (local) => ({
    local,
    persona: { nombre: 'Juan', apellido: 'Pérez' },
    unidadLabel: 'Carpa 107',
    lineas: items,
    total: 14500,
    formaPago: 'efectivo',
    nota: 'uno sin azúcar',
  })
  const ok = (extra) => ({
    tipo: 'ok',
    pedido: { ok: true, codigo: 'B-0427', numero: 427, total: 14500, unidad_label: 'Carpa 107', items, forma_pago: 'efectivo', nota: 'uno sin azúcar', ...extra },
  })

  it('botón: "Enviar pedido" por pantalla, "por WhatsApp" si no', () => {
    expect(textoBotonEnviar(LOCAL_PANTALLA)).toBe('Enviar pedido')
    expect(textoBotonEnviar(LOCAL_WA)).toBe('Enviar pedido por WhatsApp')
    expect(textoBotonEnviar(LOCAL)).toBe('Enviar pedido por WhatsApp') // sin recibe_por: WhatsApp
    expect(recibePorPantalla(LOCAL_PANTALLA)).toBe(true)
    expect(recibePorPantalla(LOCAL_WA)).toBe(false)
  })

  it('ok por pantalla: sin WhatsApp, confirmación con código, resumen y unidad', () => {
    const r = resolverEnvio(ok({ recibe_por: 'pantalla', whatsapp: null }), pedidoArmado(LOCAL_PANTALLA))
    expect(r.tipo).toBe('pantalla')
    expect(r.confirmacion).toEqual({
      recibePor: 'pantalla',
      codigo: 'B-0427',
      unidadLabel: 'Carpa 107',
      items: [
        { nombre: 'Café con leche', cantidad: 2, subtotal: 7000 },
        { nombre: 'Tostado de jamón y queso', cantidad: 1, subtotal: 7500 },
      ],
      total: 14500,
      formaPago: 'efectivo',
      nota: 'uno sin azúcar',
    })
    expect(r.confirmacion.url).toBeUndefined()
  })

  it('error de red por pantalla: sin WhatsApp, el mensaje de conexión', () => {
    const r = resolverEnvio({ tipo: 'red' }, pedidoArmado(LOCAL_PANTALLA))
    expect(r).toEqual({ tipo: 'error', mensaje: 'No pudimos enviar el pedido. Revisá tu conexión y probá de nuevo.' })
    expect(ERROR_RED_PANTALLA).toBe(r.mensaje)
  })

  it('PANTALLA_DESCONECTADA: el mensaje de la RPC, sin WhatsApp', () => {
    const mensaje = 'El café no está recibiendo pedidos online en este momento. Podés pedir en la barra.'
    expect(resolverEnvio({ tipo: 'negocio', error: 'PANTALLA_DESCONECTADA', mensaje, item: null }, pedidoArmado(LOCAL_PANTALLA))).toEqual({ tipo: 'error', mensaje })
    // Sin mensaje del servidor, uno propio (nunca WhatsApp).
    const sinMensaje = resolverEnvio({ tipo: 'negocio', error: 'PANTALLA_DESCONECTADA', mensaje: null, item: null }, pedidoArmado(LOCAL_PANTALLA))
    expect(sinMensaje.tipo).toBe('error')
    expect(sinMensaje.mensaje).toMatch(/no está recibiendo pedidos online/)
  })

  it('por WhatsApp (Mercado Playa, La Boyita hoy): ok abre wa.me con el mensaje y el código', () => {
    const local = { ...LOCAL_WA, id: 'mercadoplaya', nombre: 'Mercado Playa', whatsapp: '5492231111111' }
    const r = resolverEnvio(ok({ recibe_por: 'whatsapp', whatsapp: '5492231111111', codigo: 'M-0001' }), pedidoArmado(local))
    expect(r.tipo).toBe('whatsapp')
    expect(r.sinCodigo).toBe(false)
    expect(r.confirmacion.codigo).toBe('M-0001')
    const url = new URL(r.confirmacion.url)
    expect(url.origin + url.pathname).toBe('https://wa.me/5492231111111')
    expect(url.searchParams.get('text').split('\n')[0]).toBe('*PEDIDO MERCADO PLAYA* · #M-0001')
  })

  it('por WhatsApp: error de red abre wa.me igual, con los precios de la carta y sin código', () => {
    const r = resolverEnvio({ tipo: 'red' }, pedidoArmado(LOCAL_WA))
    expect(r.tipo).toBe('whatsapp')
    expect(r.sinCodigo).toBe(true)
    expect(r.confirmacion.codigo).toBeNull()
    const url = new URL(r.confirmacion.url)
    expect(url.pathname).toBe('/5492230000000')
    const texto = url.searchParams.get('text')
    expect(texto.split('\n')[0]).toBe('*PEDIDO LA BOYITA*')
    expect(texto).toContain('*Total: $ 14.500*')
  })

  it('errores de negocio y de servidor: mensaje, nunca WhatsApp', () => {
    expect(resolverEnvio({ tipo: 'negocio', error: 'ITEM_INVALIDO', mensaje: 'x', item: 'Cerveza' }, pedidoArmado(LOCAL_WA))).toEqual({
      tipo: 'error',
      mensaje: '"Cerveza" ya no está disponible. Sacalo del pedido.',
    })
    expect(resolverEnvio({ tipo: 'error' }, pedidoArmado(LOCAL_WA)).tipo).toBe('error')
    expect(resolverEnvio({ tipo: 'error' }, pedidoArmado(LOCAL_PANTALLA)).tipo).toBe('error')
  })
})

describe('carrito', () => {
  const items = [
    { id: 'a', nombre: 'Café', precio: '3500.00', disponible: true },
    { id: 'b', nombre: 'Medialuna', precio: 1200, disponible: false },
    { id: 'c', nombre: 'Cerveza', precio: 4000, disponible: true, alcohol: true },
  ]
  it('suma, resta y tope', () => {
    let c = cambiarCantidad({}, 'a', 1)
    c = cambiarCantidad(c, 'a', 1)
    expect(c).toEqual({ a: 2 })
    expect(cambiarCantidad(c, 'a', -2)).toEqual({})
    for (let i = 0; i < 30; i++) c = cambiarCantidad(c, 'c', 1)
    expect(c.c).toBe(MAX_POR_ITEM)
  })
  it('líneas en el orden de la carta, sin lo no disponible', () => {
    const lineas = lineasCarrito({ c: 1, a: 2, b: 3 }, items)
    expect(lineas.map((l) => l.id)).toEqual(['a', 'c'])
    expect(cantidadItems(lineas)).toBe(3)
    expect(totalLineas(lineas)).toBe(11000)
    expect(lineas[1].alcohol).toBe(true)
  })
})

describe('unidad', () => {
  const rangos = { carpa: 144, sombrilla: 40 }
  it('valida contra los rangos reales', () => {
    expect(errorUnidad({ tipo: 'carpa', numero: '107' }, rangos)).toBeNull()
    expect(errorUnidad({ tipo: 'carpa', numero: '145' }, rangos)).toMatch(/1 al 144/)
    expect(errorUnidad({ tipo: 'sombrilla', numero: '41' }, rangos)).toMatch(/1 al 40/)
    expect(errorUnidad({ tipo: 'carpa', numero: '0' }, rangos)).not.toBeNull()
    expect(errorUnidad({ tipo: null, numero: '3' }, rangos)).not.toBeNull()
    expect(errorUnidad({ tipo: 'carpa', numero: '' }, rangos)).not.toBeNull()
    expect(errorUnidad({ tipo: null, numero: '' }, rangos, { opcional: true })).toBeNull()
  })
  it('etiqueta', () => {
    expect(etiquetaUnidad({ tipo: 'carpa', numero: '107' })).toBe('Carpa 107')
    expect(etiquetaUnidad({ tipo: 'sombrilla', numero: 12 })).toBe('Sombrilla 12')
  })
})

describe('precarga del checkout', () => {
  const hoy = '2026-12-22'
  const sesion = { user: { user_metadata: { full_name: 'Lucas Fernández Paz' } } }
  it('confirmado: datos del cliente y la unidad de hoy', () => {
    const cuenta = {
      vinculo: 'confirmado',
      cliente: { nombre: 'Mariana', apellido: 'Gómez' },
      unidades_vigentes: [
        { tipo: 'carpa', numero: 19, desde: '2026-12-01', hasta: '2027-03-15' },
        { tipo: 'carpa', numero: 5, desde: '2027-01-01', hasta: '2027-01-02' },
      ],
    }
    expect(precargaPedido({ sesion, cuenta, guardado: null, hoyISO: hoy })).toEqual({
      nombre: 'Mariana',
      apellido: 'Gómez',
      unidad: { tipo: 'carpa', numero: 19 },
      opciones: [],
    })
  })
  it('confirmado con dos unidades hoy: chips para elegir', () => {
    const cuenta = {
      vinculo: 'confirmado',
      cliente: { nombre: 'M', apellido: 'G' },
      unidades_vigentes: [
        { tipo: 'carpa', numero: 19, desde: hoy, hasta: hoy },
        { tipo: 'sombrilla', numero: 3, desde: hoy, hasta: hoy },
      ],
    }
    const p = precargaPedido({ sesion, cuenta, guardado: null, hoyISO: hoy })
    expect(p.unidad).toBeNull()
    expect(p.opciones).toHaveLength(2)
  })
  it('pendiente o sin vínculo: nombre de Google, unidad vacía', () => {
    expect(precargaPedido({ sesion, cuenta: { vinculo: 'pendiente' }, guardado: { unidad: { tipo: 'carpa', numero: 1, fecha: hoy } }, hoyISO: hoy })).toEqual({
      nombre: 'Lucas',
      apellido: 'Fernández Paz',
      unidad: null,
      opciones: [],
    })
    expect(nombreDeGoogle({ user: { user_metadata: { given_name: 'Ana', family_name: 'Ruiz' } } })).toEqual({ nombre: 'Ana', apellido: 'Ruiz' })
  })
  it('sin sesión: lo guardado; la unidad solo si es de hoy', () => {
    const guardado = { nombre: 'Juan', apellido: 'Pérez', unidad: { tipo: 'carpa', numero: 107, fecha: hoy } }
    expect(precargaPedido({ sesion: null, cuenta: null, guardado, hoyISO: hoy }).unidad).toEqual({ tipo: 'carpa', numero: 107 })
    expect(unidadGuardadaDeHoy({ ...guardado, unidad: { ...guardado.unidad, fecha: '2026-12-21' } }, hoy)).toBeNull()
  })
})
