import '../../styles/proximamente.css'

/** "Próximamente" junto a un CTA de reserva cuando config_reservas_publicas.activo = false. */
export default function PildoraProximamente({ className = '' }) {
  return (
    <span className={`pildora-proximamente ${className}`.trim()} data-proximamente>
      Próximamente
    </span>
  )
}
