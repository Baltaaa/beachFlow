// Navegación fuera de la SPA (p. ej. wa.me). Siempre en la misma pestaña:
// window.open lo bloquean los navegadores de celular después de un await.
export function navegarA(url) {
  window.location.href = url
}
