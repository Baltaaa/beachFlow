import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Clock3, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import '../../../styles/pedir.css'
import { useCuentaCliente } from '../../cuenta/useCuentaCliente'
import { iniciarSesionGoogle } from '../../cuenta/auth'
import { hoyArgentinaISO } from '../../reservas/fechas'
import { eventoDataLayer } from '../../../lib/dataLayer'
import { navegarA } from '../../../lib/navegar'
import { useTituloDocumento } from '../../../lib/useTituloDocumento'
import { useCarta, useRangosUnidades } from '../hooks'
import { crearPedidoLocal } from '../api'
import { cambiarCantidad, cantidadItems, guardarCarrito, leerCarrito, lineasCarrito, totalLineas } from '../carrito'
import { estadoLocal, textoEstadoLocal } from '../horario'
import { precio } from '../formato'
import { FORMA_PAGO_LABEL, nombreCortoLocal } from '../mensaje'
import { resolverEnvio, textoBotonEnviar } from '../envio'
import { errorUnidad, etiquetaUnidad } from '../unidades'
import { guardarDatosPedido, leerDatosPedido, precargaPedido } from '../datosPedido'
import SelectorUnidad from '../SelectorUnidad'
import LogoLocal from '../LogoLocal'
import { temaLocal } from '../marcaLocal'

export const AVISO_ALCOHOL = 'Venta de alcohol solo a mayores de 18. Podemos pedirte DNI al entregar.'
const MAX_NOTA = 280
const claveConfirmacion = (localId) => `prius_pedido_enviado_${localId}`

/** La barra del navegador del celular toma el fondo del local mientras se ve la carta. */
function useColorBarraNavegador(color) {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) return
    const antes = meta.getAttribute('content')
    meta.setAttribute('content', color)
    return () => meta.setAttribute('content', antes)
  }, [color])
}

function leerConfirmacion(localId) {
  try {
    return JSON.parse(window.sessionStorage.getItem(claveConfirmacion(localId)) ?? 'null')
  } catch {
    return null
  }
}

function guardarConfirmacion(localId, datos) {
  try {
    window.sessionStorage.setItem(claveConfirmacion(localId), JSON.stringify(datos))
  } catch {
    // sin sessionStorage: al volver no se muestra la confirmación
  }
}

const limpio = (t) => (t ?? '').trim().replace(/\s+/g, ' ')
const nombreValido = (t) => limpio(t).length >= 2 && limpio(t).length <= 60

/**
 * /mi-prius/pedir/:local — carta de un local y pedido.
 * Pública (sin login). El pedido se registra con crear_pedido_local() (precios
 * y total del servidor). Según locales.recibe_por (ver envio.js):
 * - 'whatsapp': después se abre WhatsApp con el mensaje armado; si la red
 *   falla, se abre igual con los precios de la carta y sin código.
 * - 'pantalla': el pedido le llega a la pantalla del local y se muestra
 *   "Pedido <código> enviado"; sin WhatsApp. Si la red falla, el error en el
 *   checkout y el carrito queda como estaba.
 * Es una app propia del local (también se abre desde el QR de las
 * mesas del café): sin el header de la landing. Encabezado con sus colores
 * (locales.tema, o el respaldo de marcaLocal.js): "← Mi Prius" a la
 * izquierda, el logo y el estado al centro; la barra del navegador toma el
 * fondo del local (theme-color).
 */
export default function PedirLocal() {
  const { local: localId } = useParams()
  const [params, setParams] = useSearchParams()
  const { carta, estado: estadoCarta } = useCarta(localId)
  const local = carta?.local ?? null
  const nombreLocal = local ? nombreCortoLocal(local) : ''
  useTituloDocumento(nombreLocal ? `Pedí a ${nombreLocal} · Mi Prius` : 'Mi Prius · Prius Playa Grande')

  const [carrito, setCarrito] = useState(() => leerCarrito(localId))
  const [confirmacion, setConfirmacion] = useState(() => leerConfirmacion(localId))
  const [abierto, setAbierto] = useState(() => params.get('checkout') === '1')
  const [ahora, setAhora] = useState(() => new Date())

  useEffect(() => {
    guardarCarrito(localId, carrito)
  }, [localId, carrito])

  // ?checkout=1 (vuelta de Google): se abre el checkout una vez y se limpia la URL.
  useEffect(() => {
    if (params.get('checkout') === '1') {
      params.delete('checkout')
      setParams(params, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // El estado abierto/cerrado se recalcula cada minuto.
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  const items = useMemo(() => carta?.items ?? [], [carta])
  const lineas = useMemo(() => lineasCarrito(carrito, items), [carrito, items])
  const cantidad = cantidadItems(lineas)
  const total = totalLineas(lineas)
  const estado = estadoLocal(local, ahora)
  const tema = temaLocal(local, localId)
  const estilo = { '--pd-fondo': tema.fondo || '#FBEFE2', '--pd-tinta': tema.tinta || '#114542' }
  useColorBarraNavegador(tema.fondo || '#FBEFE2')

  function cambiar(itemId, delta) {
    setCarrito((c) => cambiarCantidad(c, itemId, delta))
  }

  let contenido
  if (estadoCarta === 'cargando' && !carta) {
    contenido = <div className="pd-cargando" aria-busy="true" aria-label="Cargando la carta" />
  } else if (estadoCarta === 'no_existe' || (estadoCarta === 'error' && !carta)) {
    contenido = (
      <div className="pd-vacio" data-local-no-disponible>
        <h2>{estadoCarta === 'error' ? 'No pudimos cargar la carta' : 'Este local no existe'}</h2>
        <p>{estadoCarta === 'error' ? 'Revisá tu conexión y probá de nuevo.' : 'Volvé a Mi Prius para ver los locales.'}</p>
        <Link className="pd-boton secundario" to="/mi-prius">
          Volver a Mi Prius
        </Link>
      </div>
    )
  } else if (confirmacion) {
    contenido = (
      <Confirmacion
        confirmacion={confirmacion}
        destino={localId === 'laboyita' ? 'al café' : 'al local'}
        onOtro={() => {
          try {
            window.sessionStorage.removeItem(claveConfirmacion(localId))
          } catch {
            // nada
          }
          setConfirmacion(null)
        }}
      />
    )
  } else {
    contenido = (
      <>
        {estado.estado === 'proximamente' && (
          <div className="pd-aviso" data-local-proximamente>
            <strong>Próximamente</strong>
            <span>Muy pronto vas a poder pedir a {nombreLocal} desde tu carpa o sombrilla.</span>
          </div>
        )}
        {estado.estado === 'cerrado' && (
          <div className="pd-aviso" data-local-cerrado>
            <Clock3 size={16} aria-hidden="true" />
            <span>{estado.mensaje || `Ahora está cerrado. ${textoEstadoLocal(estado)}.`}</span>
          </div>
        )}
        <Carta carta={carta} carrito={carrito} onCambiar={cambiar} habilitado={estado.estado !== 'proximamente'} />
        {tema.nota_carta && carta?.items?.length > 0 && (
          <p className="pd-nota-carta" data-nota-carta>
            {tema.nota_carta}
          </p>
        )}
      </>
    )
  }

  return (
    <div className="pd-pagina" style={estilo} data-pedir-local={localId}>
      {/* Grilla 1fr · auto · 1fr: el logo queda en el centro real de la pantalla. */}
      <header className="pd-cabecera">
        <Link to="/mi-prius" className="pd-volver" aria-label="Volver a Mi Prius">
          <ArrowLeft size={16} aria-hidden="true" /> <span>Mi Prius</span>
        </Link>
        <h1 className="pd-titulo">
          {local ? (
            <LogoLocal local={local} id={localId} className="pd-logo" alt={local.nombre} reemplazo={<span className="pd-nombre">{local.nombre}</span>} />
          ) : (
            ' '
          )}
        </h1>
        <span aria-hidden="true" />
        {/* Segunda fila, debajo del logo: así "← Mi Prius" queda centrado con el logo. */}
        {local && (
          <span className={`pd-estado ${estado.estado}`} data-estado-local={estado.estado}>
            {textoEstadoLocal(estado)}
          </span>
        )}
      </header>

      <main className="pd-contenido">{contenido}</main>

      {!confirmacion && cantidad > 0 && !abierto && (
        <div className="pd-barra">
          <button type="button" className="pd-boton" onClick={() => setAbierto(true)} data-ver-pedido>
            <ShoppingBag size={18} aria-hidden="true" />
            <span>
              Ver pedido · {cantidad} {cantidad === 1 ? 'ítem' : 'ítems'} · {precio(total)}
            </span>
          </button>
        </div>
      )}

      {abierto && !confirmacion && local && (
        <Checkout
          local={local}
          estado={estado}
          lineas={lineas}
          total={total}
          onCambiar={cambiar}
          onCerrar={() => setAbierto(false)}
          onEnviado={(datos) => {
            guardarConfirmacion(localId, datos)
            setCarrito({})
            guardarCarrito(localId, {})
            // Por pantalla no se sale de la página: la confirmación se ve ya.
            // (Por WhatsApp se ve al volver, leída de sessionStorage.)
            if (datos.recibePor === 'pantalla') {
              setConfirmacion(datos)
              setAbierto(false)
              window.scrollTo(0, 0)
            }
          }}
        />
      )}
    </div>
  )
}

function Carta({ carta, carrito, onCambiar, habilitado }) {
  const categorias = useMemo(() => carta?.categorias ?? [], [carta])
  const porCategoria = useMemo(() => {
    const m = new Map(categorias.map((c) => [c.id, []]))
    for (const i of carta?.items ?? []) m.get(i.categoria_id)?.push(i)
    return m
  }, [carta, categorias])
  const conItems = categorias.filter((c) => porCategoria.get(c.id)?.length)

  if (conItems.length === 0) {
    return (
      <div className="pd-vacio">
        <h2>La carta está en camino</h2>
        <p>Todavía no hay productos cargados.</p>
      </div>
    )
  }

  return (
    <>
      <ChipsCategorias categorias={conItems} />
      {conItems.map((c) => (
        <section key={c.id} id={`cat-${c.id}`} className="pd-categoria" aria-labelledby={`tit-${c.id}`} data-categoria={c.nombre}>
          {/* Divisor de sección: la línea va arriba (CSS) y es el único corte acá. */}
          <div className="pd-categoria-titulo">
            <h2 id={`tit-${c.id}`}>{c.nombre}</h2>
            <span className="pd-categoria-cantidad" aria-label={`${porCategoria.get(c.id).length} productos`}>
              {porCategoria.get(c.id).length}
            </span>
          </div>
          <ul>
            {porCategoria.get(c.id).map((i) => (
              <ItemCarta key={i.id} item={i} cantidad={carrito[i.id] ?? 0} onCambiar={onCambiar} habilitado={habilitado} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

/**
 * Chips de categorías: sticky debajo del header, con scroll horizontal. La
 * activa sigue al scroll de la carta; tocar una baja a su sección.
 */
function ChipsCategorias({ categorias }) {
  const [activa, setActiva] = useState(categorias[0]?.id ?? null)
  const navRef = useRef(null)

  useEffect(() => {
    let cuadro = 0
    function medir() {
      cuadro = 0
      const nav = navRef.current
      if (!nav) return
      // La sección activa es la última cuyo título ya pasó por debajo de los chips.
      const limite = nav.getBoundingClientRect().bottom + 12
      let actual = categorias[0]?.id ?? null
      for (const c of categorias) {
        const el = document.getElementById(`cat-${c.id}`)
        if (el && el.getBoundingClientRect().top <= limite) actual = c.id
      }
      // Al fondo de la página, la última (puede no llegar a pasar el límite).
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) actual = categorias.at(-1)?.id ?? actual
      setActiva(actual)
    }
    function alScroll() {
      if (!cuadro) cuadro = requestAnimationFrame(medir)
    }
    medir()
    window.addEventListener('scroll', alScroll, { passive: true })
    window.addEventListener('resize', alScroll)
    return () => {
      cancelAnimationFrame(cuadro)
      window.removeEventListener('scroll', alScroll)
      window.removeEventListener('resize', alScroll)
    }
  }, [categorias])

  // La activa, a la vista dentro de la fila (solo scroll horizontal).
  useEffect(() => {
    const nav = navRef.current
    const chip = nav?.querySelector(`[data-chip="${activa}"]`)
    if (!nav || !chip) return
    const izquierda = chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2
    nav.scrollTo({ left: Math.max(0, izquierda), behavior: 'smooth' })
  }, [activa])

  return (
    <nav ref={navRef} className="pd-chips" aria-label="Categorías">
      {categorias.map((c) => (
        <a
          key={c.id}
          href={`#cat-${c.id}`}
          data-chip={c.id}
          aria-current={activa === c.id ? 'true' : undefined}
          onClick={(e) => {
            e.preventDefault()
            setActiva(c.id)
            document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
        >
          {c.nombre}
        </a>
      ))}
    </nav>
  )
}

function ItemCarta({ item, cantidad, onCambiar, habilitado }) {
  const sinStock = !item.disponible
  return (
    <li className={`pd-item${sinStock ? ' sin-stock' : ''}`} data-item={item.nombre}>
      <div className="pd-item-texto">
        <h3>{item.nombre}</h3>
        {item.descripcion && <p>{item.descripcion}</p>}
        {item.alcohol && <p className="pd-alcohol">{AVISO_ALCOHOL}</p>}
        <span className="pd-precio">{sinStock ? 'Sin stock' : precio(item.precio)}</span>
      </div>
      {!sinStock && habilitado && <Stepper nombre={item.nombre} cantidad={cantidad} onCambiar={(d) => onCambiar(item.id, d)} />}
    </li>
  )
}

function Stepper({ nombre, cantidad, onCambiar }) {
  if (cantidad === 0) {
    return (
      <button type="button" className="pd-agregar" onClick={() => onCambiar(1)} aria-label={`Agregar ${nombre}`}>
        <Plus size={18} />
      </button>
    )
  }
  return (
    <div className="pd-stepper" role="group" aria-label={`Cantidad de ${nombre}`}>
      <button type="button" onClick={() => onCambiar(-1)} aria-label={`Quitar uno de ${nombre}`}>
        <Minus size={16} />
      </button>
      <output aria-live="polite">{cantidad}</output>
      <button type="button" onClick={() => onCambiar(1)} aria-label={`Agregar otro ${nombre}`} disabled={cantidad >= 20}>
        <Plus size={16} />
      </button>
    </div>
  )
}

function Checkout({ local, estado, lineas, total, onCambiar, onCerrar, onEnviado }) {
  const { sesion, cuenta, cargando } = useCuentaCliente()
  const rangos = useRangosUnidades()
  const hoy = hoyArgentinaISO()
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [unidad, setUnidad] = useState({ tipo: null, numero: '' })
  const [opciones, setOpciones] = useState([])
  const [precargada, setPrecargada] = useState(false)
  const formas = local.formas_pago?.length ? local.formas_pago : ['efectivo']
  const [formaPago, setFormaPago] = useState(formas[0])
  const [nota, setNota] = useState('')
  const [tocado, setTocado] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [yendoAGoogle, setYendoAGoogle] = useState(false)
  const [precargaHecha, setPrecargaHecha] = useState(false)
  const dialogoRef = useRef(null)

  // Precarga una sola vez, cuando ya se sabe si hay sesión y cuenta (ajuste de
  // estado durante el render, sin efecto).
  const listoParaPrecargar = !cargando && (!sesion || !!cuenta)
  if (listoParaPrecargar && !precargaHecha) {
    setPrecargaHecha(true)
    const p = precargaPedido({ sesion, cuenta, guardado: leerDatosPedido(), hoyISO: hoy })
    setNombre((v) => v || p.nombre)
    setApellido((v) => v || p.apellido)
    if (p.unidad) {
      setUnidad({ tipo: p.unidad.tipo, numero: String(p.unidad.numero) })
      setPrecargada(true)
    }
    setOpciones(p.opciones)
  }

  // Con el sheet abierto, la página de atrás no scrollea (solo el sheet).
  useEffect(() => {
    const html = document.documentElement
    const antes = { html: html.style.overflow, body: document.body.style.overflow }
    html.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      html.style.overflow = antes.html
      document.body.style.overflow = antes.body
    }
  }, [])

  useEffect(() => {
    dialogoRef.current?.focus()
    function tecla(e) {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  const errores = {
    nombre: nombreValido(nombre) ? null : 'Ingresá tu nombre.',
    apellido: nombreValido(apellido) ? null : 'Ingresá tu apellido.',
    unidad: errorUnidad(unidad, rangos),
    nota: nota.length > MAX_NOTA ? `Máximo ${MAX_NOTA} caracteres.` : null,
  }
  const valido = !errores.nombre && !errores.apellido && !errores.unidad && !errores.nota && lineas.length > 0
  const puedeEnviar = valido && estado.estado === 'abierto' && !enviando
  const conAlcohol = lineas.some((l) => l.alcohol)
  const etiqueta = etiquetaUnidad(unidad)

  async function entrarConGoogle() {
    setYendoAGoogle(true)
    const url = new URL(window.location.href)
    url.search = '?checkout=1'
    url.hash = ''
    const { ok } = await iniciarSesionGoogle({ volverA: url.toString() })
    if (!ok) setYendoAGoogle(false)
  }

  function abrirWhatsapp(datos) {
    onEnviado(datos)
    navegarA(datos.url)
  }

  async function enviar(e) {
    e.preventDefault()
    setTocado({ nombre: true, apellido: true, unidad: true, nota: true })
    if (!puedeEnviar) return
    setEnviando(true)
    setError('')
    const datosPersona = { nombre: limpio(nombre), apellido: limpio(apellido) }
    const res = await crearPedidoLocal({
      local: local.id,
      unidad,
      ...datosPersona,
      items: lineas,
      formaPago,
      nota: nota.trim(),
    })

    const accion = resolverEnvio(res, { local, persona: datosPersona, unidadLabel: etiqueta, lineas, total, formaPago, nota: nota.trim() })

    if (accion.tipo === 'error') {
      setEnviando(false)
      setError(accion.mensaje)
      return
    }

    guardarDatosPedido({ ...datosPersona, unidad }, hoy)
    const evento = { local: local.id, items: cantidadItems(lineas), con_sesion: !!sesion }
    if (res.tipo === 'ok') {
      eventoDataLayer('pedido_generado', { ...evento, total: Number(res.pedido.total), ...(accion.tipo === 'pantalla' && { recibe_por: 'pantalla' }) })
    } else {
      eventoDataLayer('pedido_generado', { ...evento, total, sin_codigo: true })
    }
    if (accion.tipo === 'pantalla') {
      onEnviado(accion.confirmacion)
      return
    }
    abrirWhatsapp(accion.confirmacion)
  }

  return (
    <div className="pd-sheet-fondo" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <form
        ref={dialogoRef}
        tabIndex={-1}
        className="pd-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pd-sheet-titulo"
        onSubmit={enviar}
        noValidate
        data-checkout
      >
        <div className="pd-sheet-cabecera">
          <h2 id="pd-sheet-titulo">Tu pedido</h2>
          <button type="button" className="pd-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <div className="pd-sheet-cuerpo">

          {!sesion && !cargando && (
            <button type="button" className="pd-google" onClick={entrarConGoogle} disabled={yendoAGoogle} data-checkout-google>
              {yendoAGoogle ? 'Abriendo Google…' : 'Entrá con Google y no vuelvas a escribir tus datos'}
            </button>
          )}

          <ul className="pd-lineas">
            {lineas.map((l) => (
              <li key={l.id}>
                <Stepper nombre={l.nombre} cantidad={l.cantidad} onCambiar={(d) => onCambiar(l.id, d)} />
                <span className="pd-linea-nombre">{l.nombre}</span>
                <span className="pd-linea-precio">{precio(l.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="pd-total">
            <span>Total</span>
            <strong>{precio(total)}</strong>
          </div>
          {conAlcohol && <p className="pd-alcohol">{AVISO_ALCOHOL}</p>}

          <div className="pd-campos">
            <label className="pd-campo">
              <span>Nombre</span>
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                onBlur={() => setTocado((t) => ({ ...t, nombre: true }))}
                autoComplete="given-name"
                maxLength={60}
                aria-invalid={!!(tocado.nombre && errores.nombre)}
              />
              {tocado.nombre && errores.nombre && <small role="alert">{errores.nombre}</small>}
            </label>
            <label className="pd-campo">
              <span>Apellido</span>
              <input
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                onBlur={() => setTocado((t) => ({ ...t, apellido: true }))}
                autoComplete="family-name"
                maxLength={60}
                aria-invalid={!!(tocado.apellido && errores.apellido)}
              />
              {tocado.apellido && errores.apellido && <small role="alert">{errores.apellido}</small>}
            </label>
          </div>

          <SelectorUnidad
            id="pd-unidad"
            tema="crema"
            grande
            etiqueta="¿Dónde estás?"
            ayuda={precargada ? '¿Estás en otra unidad? Cambiala acá.' : null}
            valor={unidad}
            opciones={opciones}
            onCambiar={(u) => {
              setUnidad(u)
              setTocado((t) => ({ ...t, unidad: true }))
            }}
            error={(tocado.unidad || unidad.numero) && errores.unidad ? errores.unidad : null}
          />

          <fieldset className="pd-pago">
            <legend>Forma de pago</legend>
            <div className="pd-pago-chips">
              {formas.map((f) => (
                <button key={f} type="button" aria-pressed={formaPago === f} onClick={() => setFormaPago(f)}>
                  {FORMA_PAGO_LABEL[f] ?? f}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="pd-campo">
            <span>Nota (opcional)</span>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={2}
              maxLength={MAX_NOTA + 20}
              placeholder="Ej.: uno sin azúcar"
              aria-invalid={!!errores.nota}
            />
            <small className={errores.nota ? 'pd-error-txt' : ''}>
              {nota.length}/{MAX_NOTA}
            </small>
          </label>

          {etiqueta && !errores.unidad && (
            <div className="pd-resumen" data-resumen-unidad>
              <span>Te lo llevamos a</span>
              <strong>{etiqueta.toUpperCase()}</strong>
            </div>
          )}
        </div>

        <div className="pd-sheet-pie">
          {error && (
            <p className="pd-error" role="alert" data-error-pedido>
              {error}
            </p>
          )}

          <button type="submit" className="pd-boton pd-enviar" disabled={!puedeEnviar} data-enviar-pedido>
            {enviando
              ? 'Generando pedido…'
              : estado.estado === 'cerrado'
                ? textoEstadoLocal(estado)
                : estado.estado === 'proximamente'
                  ? 'Próximamente'
                  : textoBotonEnviar(local)}
          </button>
        </div>
      </form>
    </div>
  )
}

function Confirmacion({ confirmacion, destino, onOtro }) {
  if (confirmacion.recibePor === 'pantalla') return <ConfirmacionPantalla confirmacion={confirmacion} destino={destino} onOtro={onOtro} />
  return (
    <div className="pd-confirmacion" role="status" data-pedido-generado={confirmacion.codigo ?? ''}>
      <h2>{confirmacion.codigo ? `Pedido #${confirmacion.codigo} generado.` : 'Pedido armado.'}</h2>
      <p>Tocá Enviar en WhatsApp para que le llegue {destino}.</p>
      <a className="pd-boton" href={confirmacion.url}>
        Abrir WhatsApp de nuevo
      </a>
      <button type="button" className="pd-boton secundario" onClick={onOtro}>
        Hacer otro pedido
      </button>
    </div>
  )
}

/** Local que recibe por pantalla: el pedido ya está en el local; sin WhatsApp. */
function ConfirmacionPantalla({ confirmacion, destino, onOtro }) {
  const { codigo, unidadLabel, items, total, formaPago, nota } = confirmacion
  return (
    <div className="pd-confirmacion" role="status" data-pedido-enviado={codigo}>
      <h2>
        Pedido {codigo} enviado {destino}
      </h2>
      <ul className="pd-confirmacion-lineas" data-resumen-pedido>
        {items.map((i, n) => (
          <li key={n}>
            <span>
              {i.cantidad} x {i.nombre}
            </span>
            <span>{precio(i.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="pd-total">
        <span>Total</span>
        <strong>{precio(total)}</strong>
      </div>
      <p className="pd-confirmacion-pago">
        Pago: {FORMA_PAGO_LABEL[formaPago] ?? formaPago}
        {nota ? ` · Nota: ${nota}` : ''}
      </p>
      {unidadLabel && (
        <div className="pd-resumen" data-resumen-unidad>
          <span>Te lo llevamos a</span>
          <strong>{unidadLabel.toUpperCase()}</strong>
        </div>
      )}
      <button type="button" className="pd-boton secundario" onClick={onOtro}>
        Hacer otro pedido
      </button>
    </div>
  )
}
