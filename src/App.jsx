import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom'
import LandingPage from './pages/LandingPage'

// La reserva online (plano, calendario, Turnstile, teléfonos) y /r/:codigo
// también en chunks propios: así la landing y Mi Prius no los bajan.
const ReservaPublica = lazy(() => import('./pages/ReservaPublica'))
const Reservar = lazy(() => import('./pages/Reservar'))
const PasoFechas = lazy(() => import('./features/reservas/pagina/PasoFechas'))
const PasoLugar = lazy(() => import('./features/reservas/pagina/PasoLugar'))
const PasoConfirmar = lazy(() => import('./features/reservas/pagina/PasoConfirmar'))
const PasoListo = lazy(() => import('./features/reservas/pagina/PasoListo'))
const PasoPago = lazy(() => import('./features/reservas/pagina/PasoPago'))

// Mi Prius y la carta de los locales van en chunks propios: el QR de las
// carpas abre /mi-prius y /mi-prius/pedir/:local desde el celular, sin bajar
// el resto de la app.
const MiPrius = lazy(() => import('./pages/MiPrius'))
const CentroMiPrius = lazy(() => import('./features/cuenta/pagina/CentroMiPrius'))
const PedirLocal = lazy(() => import('./features/pedidos/pagina/PedirLocal'))
const tab = (nombre) => lazy(() => import('./features/cuenta/pagina/TabsCuenta').then((m) => ({ default: m[nombre] })))
const TabHoy = tab('TabHoy')
const TabUnidad = tab('TabUnidad')
const TabReservas = tab('TabReservas')
const DetalleReserva = tab('DetalleReserva')
const TabPedidos = tab('TabPedidos')
const TabActividades = tab('TabActividades')

/** Mientras baja el chunk: el fondo de la página, sin spinner. */
function Cargando({ crema = false, claro = false }) {
  return <div aria-busy="true" style={{ minHeight: '100dvh', background: crema ? '#FBEFE2' : claro ? '#F6F6F4' : '#0B1116' }} />
}

const conCarga = (elemento, props) => <Suspense fallback={<Cargando {...props} />}>{elemento}</Suspense>
// Dentro de un shell ya montado (Mi Prius, /reservar): un skeleton, no la pantalla entera.
const enShell = (elemento) => <Suspense fallback={<div className="skeleton sk-empty" aria-busy="true" />}>{elemento}</Suspense>

/** /mi-cuenta/* → /mi-prius/* (lo mismo que hace _redirects en Cloudflare, del lado del cliente). */
function DeMiCuentaAMiPrius() {
  const { '*': resto = '' } = useParams()
  const { search, hash } = useLocation()
  return <Navigate to={`/mi-prius${resto ? `/${resto}` : ''}${search}${hash}`} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/r/:codigo" element={conCarga(<ReservaPublica />, { claro: true })} />
        {/* QR de las carpas: HTTPS://PRIUSPLAYAGRANDE.COM.AR/Q (React Router no distingue mayúsculas). */}
        <Route path="/q" element={<Navigate to="/mi-prius?origen=qr" replace />} />
        {/* Reserva online en 3 pasos (12/2026): cada paso es una ruta. */}
        <Route path="/reservar" element={conCarga(<Reservar />)}>
          <Route index element={enShell(<PasoFechas />)} />
          <Route path="lugar" element={enShell(<PasoLugar />)} />
          <Route path="confirmar" element={enShell(<PasoConfirmar />)} />
          <Route path="listo" element={enShell(<PasoListo />)} />
          {/* Checkout simulado (VITE_PAGO_ONLINE_MODO=simulado). */}
          <Route path="pago" element={enShell(<PasoPago />)} />
          <Route path="pago/:etapa" element={enShell(<PasoPago />)} />
          <Route path="*" element={<Navigate to="/reservar" replace />} />
        </Route>
        <Route path="/mi-cuenta/*" element={<DeMiCuentaAMiPrius />} />
        <Route path="/mi-prius/pedir/:local" element={conCarga(<PedirLocal />, { crema: true })} />
        <Route path="/mi-prius" element={conCarga(<MiPrius />)}>
          <Route index element={enShell(<CentroMiPrius />)} />
          <Route path="hoy" element={enShell(<TabHoy />)} />
          <Route path="unidad" element={enShell(<TabUnidad />)} />
          <Route path="reservas" element={enShell(<TabReservas />)} />
          <Route path="reservas/:codigo" element={enShell(<DetalleReserva />)} />
          <Route path="pedidos" element={enShell(<TabPedidos />)} />
          <Route path="actividades" element={enShell(<TabActividades />)} />
          <Route path="*" element={<Navigate to="/mi-prius" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
