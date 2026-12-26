// Textos del flujo de reservas públicas. Fuente de verdad: el prompt de la
// Fase 4B y el CLAUDE.md de priusApp (códigos de error de las Edge
// Functions). Ante la duda, menos texto — y nunca "garantizada",
// "asegurada" ni "confirmada" para una reserva que todavía no se pagó.

// Se activa en la Fase 5 (entrega de QR por email).
export const EMAIL_RESERVA_ACTIVO = false

export const MENSAJE_SUJETO_A_DISPONIBILIDAD = (hora) =>
  `Tu reserva queda preconfirmada y sujeta a disponibilidad hasta que abones en la recepción del balneario. Te guardamos el lugar hasta las ${hora} del primer día: si no llegás y abonás antes de esa hora, se libera.`

export const CHECKBOX_SUJETO_A_DISPONIBILIDAD =
  'Entiendo que mi reserva queda sujeta a disponibilidad hasta que realice el pago en el balneario.'

export const MENSAJE_PRECONFIRMADA_PASO6 = (hora, fechaInicio) =>
  `Reserva preconfirmada. Se confirma al abonar en recepción, hasta las ${hora} del ${fechaInicio}.`

export const BADGE_PRECONFIRMADA = 'Preconfirmada — pagás al llegar'
export const BADGE_CONFIRMADA = 'Confirmada'
export const MENSAJE_VENCIDA =
  'Esta reserva venció porque no se abonó a tiempo y el lugar se liberó. Podés hacer una nueva.'

export const MENSAJE_RESERVA_NO_ENCONTRADA = 'No encontramos esa reserva.'

// Reservas online apagadas (config_reservas_publicas.activo = false, o la RPC
// respondió reservas_desactivadas): "Próximamente", con salida al cotizador
// y a WhatsApp.
export const MENSAJE_RESERVAS_PAUSADAS =
  'Muy pronto vas a poder reservar tu carpa o sombrilla online. Mientras tanto, pedí tu cotización o escribinos por WhatsApp y te respondemos a la brevedad.'

export const MENSAJE_SIN_TARIFA =
  'Todavía no hay reservas online para esas fechas.'

export const MENSAJE_GRUPO_GRANDE =
  'Para grupos de este tamaño, coordinamos con vos directamente.'

export const MENSAJE_SIN_LUGAR = 'No quedan lugares para esas fechas.'

export const MENSAJE_SIN_VECINA =
  'No hay otra unidad libre para esas fechas.'

export const MENSAJE_UNIDAD_TOMADA = 'Alguien reservó esa unidad recién.'

// Fase 6B: cambió las fechas desde el header y lo que tenía elegido no está
// libre en las nuevas.
export const MENSAJE_UNIDAD_OCUPADA_EN_FECHAS =
  'Lo que elegiste no está libre en las fechas nuevas. Elegí otro lugar.'

// Mobile: el primer toque sobre una casilla chica acerca en vez de elegir.
export const MENSAJE_TOCAR_DE_NUEVO = 'Tocá de nuevo para elegir'

export const AYUDA_EMAIL = 'Te enviamos tu código de reserva acá'

export const LINK_CONSULTA_TEMPORADA = '¿Temporada completa? Consultanos'

// ── Cuenta de cliente / login con Google (Fase 5B) ────────────────────────
// Fechas y Lugar siguen siendo anónimos: el login se pide recién en
// Confirmar, antes de confirmar y pagar.
export const LOGIN_TITULO = 'Identificate para reservar'
export const LOGIN_EXPLICACION =
  'Para reservar y pagar necesitamos identificarte. Si ya sos cliente del balneario, te reconocemos automáticamente.'
export const LOGIN_USO_DATOS =
  'Usamos tu nombre y email de Google solo para gestionar tu reserva.'
export const LOGIN_BOTON = 'Continuar con Google'
export const LOGIN_ERROR = 'No pudimos iniciar sesión con Google. Probá de nuevo.'
export const SESION_VENCIDA = 'Tu sesión venció, iniciá sesión de nuevo'

// Vuelta de Google con ?error=...&error_code=... (Supabase los manda en la
// query y en el fragmento).
export const LOGIN_ERROR_ALTA_DESHABILITADA =
  'No pudimos crear tu cuenta en este momento. Escribinos por WhatsApp y te ayudamos.'
export const LOGIN_CANCELADO = 'Cancelaste el inicio de sesión con Google. Podés intentarlo de nuevo.'

/** Mensaje para "Tus datos" según el error con el que volvió el login. */
export function mensajeDeErrorOAuth({ error, codigo } = {}) {
  if (codigo === 'signup_disabled') return LOGIN_ERROR_ALTA_DESHABILITADA
  // Google devuelve access_denied cuando el cliente cancela en su pantalla.
  if (error === 'access_denied' || codigo === 'access_denied') return LOGIN_CANCELADO
  return LOGIN_ERROR
}

export const CUENTA_CONECTADO = (email) => `Conectado como ${email}`
export const CUENTA_CAMBIAR = 'Cambiar cuenta'
export const CUENTA_BIENVENIDA = (nombre) => `Hola, ${nombre}`
export const CUENTA_UNIDAD_VIGENTE = (texto) => `Tu unidad esta temporada: ${texto}`
export const CUENTA_DATO_MAL = '¿Algún dato está mal? Escribinos'
export const CUENTA_PENDIENTE =
  'Encontramos un registro con esos datos. Lo confirmamos en recepción cuando llegues; tu reserva queda igual a tu nombre.'
export const CUENTA_NINGUNO_TITULO = 'Completá tus datos'
export const CUENTA_NINGUNO_BAJADA =
  'Es la primera vez que reservás online con esta cuenta. Con estos datos te damos de alta.'
export const CUENTA_EMAIL_FIJO = 'Es el email de tu cuenta de Google y no se puede editar acá.'
// completar_cuenta() respondió ok pero la cuenta sigue sin vínculo: los datos
// coinciden con un cliente que ya tiene otra cuenta, o con varios (el
// "conflicto" de priusApp no crea fila en clientes_cuentas). Nunca se vuelve
// al form en silencio.
export const CUENTA_NO_VINCULADA =
  'No pudimos vincular tu cuenta con esos datos. Escribinos por WhatsApp y te ayudamos.'

// ── /reservar en 3 pasos (12/2026) ────────────────────────────────────────
export const RESERVAR_EYEBROW = 'Reservá online'
export const RESERVAR_TITULO = 'Tu lugar en la playa,'
export const RESERVAR_TITULO_DESTACADO = 'en tres pasos.'
export const RESERVAR_BAJADA = 'Elegí las fechas, tu lugar en el plano y confirmá.'

export const PASOS_RESERVAR = [
  { id: 'fechas', label: 'Fechas', titulo: 'Fechas', ruta: '/reservar' },
  { id: 'lugar', label: 'Lugar', titulo: 'Elegí tu lugar', ruta: '/reservar/lugar' },
  { id: 'confirmar', label: 'Confirmar', titulo: 'Confirmá tu reserva', ruta: '/reservar/confirmar' },
]

// Fila de título de /reservar (LayoutReservar), una por paso: el eyebrow y el
// texto con su segunda parte en dorado (<em>).
export const TITULOS_RESERVAR = {
  fechas: { eyebrow: 'Reservá online · Paso 1 de 3', texto: 'Elegí', destacado: 'tus fechas' },
  // "Pausadas" no es un paso: sin "Paso N de 3" y sin stepper.
  pausadas: { eyebrow: RESERVAR_EYEBROW, texto: RESERVAR_TITULO, destacado: RESERVAR_TITULO_DESTACADO },
  lugar: { eyebrow: 'Paso 2 de 3', texto: 'Elegí', destacado: 'tu lugar' },
  confirmar: { eyebrow: 'Paso 3 de 3', texto: 'Confirmá', destacado: 'tu reserva' },
  pago: { eyebrow: 'Paso 3 de 3', texto: 'Pago', destacado: 'online', chip: 'Simulación' },
  listo: { eyebrow: 'Listo', texto: 'Tu', destacado: 'reserva' },
  listoSimulado: { eyebrow: 'Listo', texto: 'Pago aprobado', destacado: '(simulación)' },
}

export const FECHAS_TITULO = '¿Cuándo venís?'
export const STEPPER_VOLVER_INICIO = 'Volver al inicio'
export const PERSONAS_TEXTO = (n) => `${n} persona${n === 1 ? '' : 's'}`
export const TIPO_HASTA = (capacidad) => `hasta ${capacidad}`
export const FECHAS_MODO = { dia: 'Día', periodo: 'Período' }
export const FECHAS_AYUDA = {
  dia: 'Elegí el día. Con las flechas te movés de a un día.',
  periodo: 'Tocá el primer día y después el último.',
}
export const FECHAS_FALTA_HASTA = 'Elegí el último día'
export const FECHAS_MINIMO_PERIODO = 'Un período es de 2 días o más. Para un solo día, elegí "Día".'
export const FECHAS_ERROR_CONSULTA = 'No pudimos consultar esas fechas. Probá de nuevo.'
export const PERSONAS_TITULO = 'Personas'
export const TIPO_TITULO = '¿Carpa o sombrilla?'
export const TIPO_NOMBRE = { carpa: 'Carpa', sombrilla: 'Sombrilla' }
export const TIPO_ELEGI_FECHAS = 'Elegí las fechas para ver el precio'
export const TIPO_CONSULTANDO = 'Consultando precio…'
export const TIPO_UNIDAD = {
  carpa: (capacidad) => `Carpa · hasta ${capacidad} personas`,
  sombrilla: (capacidad) => `Sombrilla · hasta ${capacidad} personas`,
}
export const TIPO_SIN_TARIFA = 'Sin tarifa online'
export const TIPO_PRECIO_EFECTIVO = 'en efectivo'
export const TIPO_POR_UNIDADES = (cantidad, tipo) => `por ${cantidad} ${tipo === 'carpa' ? 'carpas' : 'sombrillas'}`
export const TIPO_GRUPO_GRANDE = (max, tipo) =>
  `Para tantas personas hacen falta más de ${max} ${tipo === 'carpa' ? 'carpas' : 'sombrillas'}.`
export const TIPO_CONSULTAR = 'Consultanos'
export const FECHAS_CTA = 'Ver lugares libres'

export const LUGAR_ELEGI = 'Elegí tu lugar en el plano'
export const LUGAR_ELEGI_POR_MI = 'Elegí por mí'
export const LUGAR_CONTINUAR = 'Continuar'
export const LUGAR_PRECIO_ESTIMADO = (precio) => `${precio} estimado en efectivo`
export const LUGAR_PRECIO_CORTO = (precio) => `${precio} · efectivo`
export const MENSAJE_ELEGI_SIN_LUGAR = 'No quedan lugares libres para esas fechas'

export const CONFIRMAR_RESUMEN = 'Tu reserva'
export const CONFIRMAR_CAMBIAR = 'Cambiar'
export const CONFIRMAR_DATOS = 'Tus datos'
export const CONFIRMAR_PAGO = 'Cómo pagás'
export const CONFIRMAR_PAGO_AYUDA = 'Pagás en la recepción del balneario.'
export const CONFIRMAR_CALCULANDO = 'Calculando precios…'
export const CONFIRMAR_MEJOR_TARIFA = 'Mejor tarifa'
export const CONFIRMAR_BOTON = 'Confirmar reserva'
export const CONFIRMAR_ENVIANDO = 'Confirmando…'
export const CONFIRMAR_FALTA_SESION = 'Ingresá con Google para confirmar.'
export const CONFIRMAR_FALTA_DATOS = 'Completá tus datos para confirmar.'
export const RESUMEN_PERSONAS = 'Personas'
export const CUENTA_GUARDAR = 'Guardar mis datos'
export const CUENTA_GUARDANDO = 'Guardando…'

export const LISTO_EYEBROW = 'Reserva preconfirmada'
export const LISTO_VER_EN_CUENTA = 'Ver en Mi Prius'
export const LISTO_VOLVER = 'Volver al inicio'
export const LISTO_A_ABONAR = 'A abonar en recepción'
export const LISTO_EMAIL = (email) => `También te lo enviamos a ${email}`

// ── Simulador de pago online con Mercado Pago (VITE_PAGO_ONLINE_MODO) ────
// Es una simulación: no se cobra nada y la reserva no se guarda. Por eso
// tampoco acá se usa "confirmada", "garantizada" ni "asegurada".
export const PAGO_OPCION = 'Pagar online con Mercado Pago'
export const PAGO_CHIP_SIMULACION = 'Simulación'
export const PAGO_AVISO_CONFIRMAR = 'Esto es una simulación: no se cobra nada y la reserva no se guarda.'
export const PAGO_FRANJA = 'Modo simulación · No se cobra nada y la reserva no se guarda.'
export const PAGO_BOTON = (monto) => `Pagar ${monto}`
export const PAGO_ETAPAS = { resumen: 'Resumen del pago', medio: 'Medio de pago', escenario: 'Resultado a simular' }
export const PAGO_ETAPA_DE = (n, total) => `Paso ${n} de ${total}`
export const PAGO_CONCEPTO = (unidades, fechas, personas) => `Reserva ${unidades} · ${fechas} · ${personas}`
export const PAGO_CONCEPTO_LABEL = 'Concepto'
export const PAGO_TOTAL = 'Total'
export const PAGO_PAGAS_CON = 'Pagás con Mercado Pago'
export const PAGO_CONTINUAR = 'Continuar'
export const PAGO_VOLVER = 'Volver'
export const PAGO_MEDIOS = {
  credit_card: 'Tarjeta de crédito',
  debit_card: 'Tarjeta de débito',
  account_money: 'Dinero en cuenta de Mercado Pago',
}
export const PAGO_CUOTAS = 'Cuotas'
export const PAGO_CUOTA = (n) => (n === 1 ? '1 cuota' : `${n} cuotas`)
export const PAGO_CUOTAS_AYUDA = 'Solo para ver cómo sería: el monto no cambia.'
export const PAGO_ESCENARIO_AYUDA =
  'En las pruebas de Mercado Pago, el nombre del titular de la tarjeta de prueba define el resultado. Acá no se carga ningún dato de tarjeta: elegí qué querés simular.'
export const PAGO_ESCENARIOS = {
  APRO: 'Pago aprobado',
  CONT: 'Pago pendiente',
  OTHE: 'Rechazado por error general',
  FUND: 'Rechazado por saldo insuficiente',
  SECU: 'Rechazado por código de seguridad',
  CALL: 'Requiere autorización del banco',
}
export const PAGO_TITULAR = (codigo) => `Titular de prueba: ${codigo}`
export const PAGO_PROCESANDO = 'Procesando tu pago…'
export const PAGO_OPERACION = 'Operación'
export const PAGO_APROBADO_BADGE = 'Pago aprobado · Simulación'
export const PAGO_APROBADO_TITULO = 'Pago aprobado (simulación)'
export const PAGO_APROBADO_TEXTO =
  'Así se vería tu reserva pagada online. Como es una simulación, no se cobró nada y la reserva no se guardó.'
export const PAGO_QR_PLACEHOLDER = 'Simulación: acá va el QR de tu reserva'
export const PAGO_PENDIENTE_TITULO = 'Tu pago está en revisión'
export const PAGO_PENDIENTE_TEXTO =
  'Mercado Pago está revisando el pago y avisa el resultado en unos minutos. En la versión real, tu lugar queda apartado hasta entonces.'
export const PAGO_RECHAZADO_TITULO = 'No se pudo completar el pago'
// Un texto por status_detail, sin culpar al cliente.
export const PAGO_RECHAZOS = {
  cc_rejected_other_reason: 'Mercado Pago no pudo procesar este pago. Podés probar de nuevo con otro medio.',
  cc_rejected_insufficient_amount: 'El medio de pago no tiene saldo disponible para este monto. Podés probar con otro medio.',
  cc_rejected_bad_filled_security_code: 'No se pudo validar el código de seguridad de la tarjeta. Podés revisarlo o probar con otro medio.',
  cc_rejected_call_for_authorize: 'El banco necesita autorizar este pago. Podés autorizarlo con tu banco y volver a intentar, o probar con otro medio.',
}
export const PAGO_PROBAR_OTRO = 'Probar con otro medio'
export const PAGO_SIMULAR_OTRA_VEZ = 'Simular otra vez'
export const PAGO_SIMULAR_OTRA_RESERVA = 'Simular otra reserva'
export const PAGO_RESUMEN = {
  unidades: 'Unidades',
  fechas: 'Fechas',
  personas: 'Personas',
  medio: 'Medio',
  cuotas: 'Cuotas',
  monto: 'Monto',
}

export const PAUSADAS_TITULO = 'Reservas online · Próximamente'
export const PAUSADAS_COTIZAR = 'Pedir cotización'
export const DEJAR_CONSULTA = 'Dejar mi consulta'
export const CONSULTAR = 'Consultar'

// Estados de CeldaClara (src/components/plano) en el orden de la leyenda.
export const LEYENDA_PLANO = [
  { estado: 'libre', label: 'Libre' },
  { estado: 'ocupada', label: 'Ocupada' },
  { estado: 'elegida', label: 'Tu elección' },
  { estado: 'sugerida', label: 'Sugerida' },
]

// Mensajes de negocio de las Edge Functions (crear-reserva-publica,
// consultar-reserva, lead-reserva). Códigos documentados en el CLAUDE.md de
// priusApp — no inventar ninguno nuevo desde este repo.
export const MENSAJES_ERROR = {
  reservas_desactivadas: MENSAJE_RESERVAS_PAUSADAS,
  tipo_no_habilitado: 'Ese tipo de alquiler no está disponible online para esas fechas.',
  fechas_invalidas: 'Las fechas elegidas no son válidas.',
  fuera_de_temporada: 'Esas fechas están fuera de temporada.',
  fuera_de_anticipacion: 'Esas fechas están demasiado lejos para reservar online.',
  corte_horario_hoy: 'Ya pasó el horario para reservar el día de hoy online.',
  capacidad_excedida: MENSAJE_GRUPO_GRANDE,
  unidades_invalidas: 'Esa selección ya no está disponible. Volvé a elegir en el plano.',
  unidad_no_disponible: 'Esa unidad se acaba de ocupar. Elegí otra en el plano.',
  sin_vecina_disponible: MENSAJE_SIN_VECINA,
  limite_por_telefono: 'Ya tenés el máximo de reservas activas con este teléfono.',
  limite_por_cuenta: 'Ya tenés el máximo de reservas activas con tu cuenta.',
  login_requerido: SESION_VENCIDA,
  cuenta_personal: 'Esa cuenta es del personal del balneario. Entrá con tu cuenta personal para reservar.',
  sin_email: 'Tu cuenta de Google no tiene un email asociado. Probá con otra cuenta.',
  sin_tarifa: MENSAJE_SIN_TARIFA,
  no_encontrada: MENSAJE_RESERVA_NO_ENCONTRADA,
  datos_invalidos: 'Revisá los datos ingresados.',
  captcha_invalido: 'No pudimos verificar que sos una persona. Probá de nuevo.',
  rate_limited: 'Probá de nuevo en unos minutos.',
  interno: 'Algo salió mal. Intentá de nuevo o escribinos directamente por WhatsApp.',
}

export function mensajeDeError(codigo) {
  return MENSAJES_ERROR[codigo] ?? MENSAJES_ERROR.interno
}
