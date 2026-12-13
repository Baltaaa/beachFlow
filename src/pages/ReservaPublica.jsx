import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, Download, MapPin, Phone, RotateCw, SearchX } from "lucide-react";
import { consultarReserva } from "../features/reservas/api";
import { useConfigReservas } from "../features/reservas/useConfigReservas";
import { REGEX_CODIGO } from "../lib/reservas-contrato";
import { MENSAJE_RESERVA_NO_ENCONTRADA } from "../features/reservas/mensajes";
import { resumenFechas, formatoPesos } from "../features/reservas/fechas";
import { useCuentaCliente } from "../features/cuenta/useCuentaCliente";
import { iniciarSesionGoogle, urlDeEstaPagina } from "../features/cuenta/auth";
import BotonGoogle from "../features/cuenta/BotonGoogle";
import ShellCuenta from "../features/cuenta/pagina/ShellCuenta";
import { TarjetaDetalle } from "../features/cuenta/pagina/TabsCuenta";
import { textoEstadoReserva } from "../features/cuenta/datosCuenta";
import { useQrReserva } from "../features/cuenta/pagina/useQrReserva";

const TIPO_LABEL = { carpa: "Carpa", sombrilla: "Sombrilla" };
const MAPS_URL = "https://www.google.com/maps/place/?q=place_id:ChIJQaFra8rdhJURflMJm96GTPQ";
const WHATSAPP_URL = "https://wa.me/542235765482";

export const TEXTO_INGRESAR_RESERVAS = "Ingresá para ver todas tus reservas";

// /r/:codigo — la URL del QR y del link compartido.
// - Con sesión y la reserva en reservas_web de esa cuenta: redirige a
//   /mi-cuenta/reservas/<codigo> (ahí está todo, con su QR).
// - Sin sesión, o si no es suya: la página pública con datos mínimos
//   (consultar-reserva), con el branding de la landing y la invitación a
//   ingresar.
// Dibujo (rebranding 12/2026): el mismo shell de Mi cuenta (Bolt), con el
// detalle de la reserva en .detail-card.
export default function ReservaPublica() {
  const { codigo } = useParams();
  const { sesion, cuenta, cargando: cargandoCuenta } = useCuentaCliente();
  const esMia = !!cuenta?.reservas_web?.some((r) => r.codigo === codigo);
  // Con sesión, se espera a saber si es suya antes de mostrar la pública
  // (si no, se vería un instante y después saltaría).
  const decidiendo = cargandoCuenta && (!sesion || !cuenta);

  if (sesion && esMia) return <Navigate to={`/mi-cuenta/reservas/${codigo}`} replace />;

  return (
    <ShellCuenta eyebrow="Tu reserva" titulo="Prius Playa Grande">
      <div className="public-wrap">
        {decidiendo ? <Cargando /> : <DetallePublico codigo={codigo} conSesion={!!sesion} />}
      </div>
    </ShellCuenta>
  );
}

function Cargando() {
  return (
    <div className="empty-state" data-reserva-publica>
      <div className="empty-icon">
        <RotateCw size={22} strokeWidth={1.8} />
      </div>
      <h2>Cargando…</h2>
    </div>
  );
}

function DetallePublico({ codigo, conSesion }) {
  const codigoValido = !!codigo && REGEX_CODIGO.test(codigo);
  const [resultado, setResultado] = useState({ codigo: null, reserva: null });
  // consultar_reserva_publica() no devuelve hora_corte_noshow — se pide
  // aparte para el texto del bloque "sujeta a disponibilidad".
  const { config } = useConfigReservas();
  const qr = useQrReserva(resultado.reserva ? codigo : null);

  useEffect(() => {
    if (!codigoValido) return;
    let cancelado = false;
    consultarReserva(codigo)
      .then((data) => {
        if (!cancelado) setResultado({ codigo, reserva: data ?? null });
      })
      .catch(() => {
        if (!cancelado) setResultado({ codigo, reserva: null });
      });
    return () => {
      cancelado = true;
    };
  }, [codigo, codigoValido]);

  const estado = !codigoValido ? "no_encontrada" : resultado.codigo !== codigo ? "cargando" : resultado.reserva ? "ok" : "no_encontrada";
  const reserva = resultado.reserva;
  const explicacion = textoEstadoReserva(reserva, config);

  const datos = reserva
    ? [
        ...(reserva.unidades?.length > 0
          ? [["Unidades", reserva.unidades.map((u) => `${TIPO_LABEL[u.tipo] || u.tipo} ${u.numero}`).join(" + ")]]
          : []),
        ...(reserva.desde ? [["Fechas", resumenFechas(reserva.desde, reserva.hasta)]] : []),
        ...(reserva.cantidad_personas != null ? [["Personas", reserva.cantidad_personas]] : []),
        ...(reserva.saldo != null && reserva.saldo > 0 ? [["A abonar", formatoPesos(reserva.saldo)]] : []),
      ]
    : [];

  return (
    <>
      {estado === "cargando" && <Cargando />}

      {estado === "no_encontrada" && (
        <div className="empty-state" data-reserva-publica>
          <div className="empty-icon">
            <SearchX size={22} strokeWidth={1.8} />
          </div>
          <h2>{MENSAJE_RESERVA_NO_ENCONTRADA}</h2>
          <Link className="yellow-button" to="/">
            Volver al inicio <ArrowUpRight size={15} />
          </Link>
        </div>
      )}

      {estado === "ok" && reserva && (
        <TarjetaDetalle
          data-reserva-publica
          codigo={codigo}
          estado={reserva.estado}
          qr={qr}
          titular={reserva.titular}
          explicacion={explicacion}
          datos={datos}
          acciones={
            <>
              <a className="yellow-button" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <Phone size={15} /> WhatsApp del balneario
              </a>
              {qr && (
                <a className="outline-button on-light" href={qr} download={`prius-${codigo}.png`}>
                  <Download size={15} /> Descargar QR
                </a>
              )}
              <a className="outline-button on-light" href={MAPS_URL} target="_blank" rel="noopener noreferrer">
                <MapPin size={15} /> Cómo llegar
              </a>
            </>
          }
        />
      )}

      <InvitacionCuenta conSesion={conSesion} />
    </>
  );
}

// Debajo de la tarjeta: sin sesión, ingresar (vuelve a esta misma URL y, si
// la reserva es suya, termina en /mi-cuenta); con sesión de otra cuenta, sus
// propias reservas.
function InvitacionCuenta({ conSesion }) {
  const [yendo, setYendo] = useState(false);
  async function ingresar() {
    setYendo(true);
    const { ok } = await iniciarSesionGoogle({ volverA: urlDeEstaPagina() });
    if (!ok) setYendo(false);
  }
  return (
    <div data-invitacion-cuenta className="public-invite">
      {conSesion ? (
        <Link to="/mi-cuenta/reservas">
          Ver mis reservas <ArrowUpRight size={14} />
        </Link>
      ) : (
        <>
          <strong>{TEXTO_INGRESAR_RESERVAS}</strong>
          <div>
            <BotonGoogle onClick={ingresar} cargando={yendo}>
              Ingresar con Google
            </BotonGoogle>
          </div>
        </>
      )}
    </div>
  );
}
