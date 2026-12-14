import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import ReservaPublica from './pages/ReservaPublica'
import MiCuenta from './pages/MiCuenta'
import Reservar from './pages/Reservar'
import PasoFechas from './features/reservas/pagina/PasoFechas'
import PasoLugar from './features/reservas/pagina/PasoLugar'
import PasoConfirmar from './features/reservas/pagina/PasoConfirmar'
import PasoListo from './features/reservas/pagina/PasoListo'
import PasoPago from './features/reservas/pagina/PasoPago'
import {
  DetalleReserva,
  TabActividades,
  TabHoy,
  TabPedidos,
  TabReservas,
  TabUnidad,
} from './features/cuenta/pagina/TabsCuenta'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/r/:codigo" element={<ReservaPublica />} />
        {/* Reserva online en 3 pasos (12/2026): cada paso es una ruta. */}
        <Route path="/reservar" element={<Reservar />}>
          <Route index element={<PasoFechas />} />
          <Route path="lugar" element={<PasoLugar />} />
          <Route path="confirmar" element={<PasoConfirmar />} />
          <Route path="listo" element={<PasoListo />} />
          {/* Checkout simulado (VITE_PAGO_ONLINE_MODO=simulado). */}
          <Route path="pago" element={<PasoPago />} />
          <Route path="pago/:etapa" element={<PasoPago />} />
          <Route path="*" element={<Navigate to="/reservar" replace />} />
        </Route>
        <Route path="/mi-cuenta" element={<MiCuenta />}>
          <Route index element={<Navigate to="hoy" replace />} />
          <Route path="hoy" element={<TabHoy />} />
          <Route path="unidad" element={<TabUnidad />} />
          <Route path="reservas" element={<TabReservas />} />
          <Route path="reservas/:codigo" element={<DetalleReserva />} />
          <Route path="pedidos" element={<TabPedidos />} />
          <Route path="actividades" element={<TabActividades />} />
          <Route path="*" element={<Navigate to="/mi-cuenta/hoy" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
