let animando = false;

/**
 * Cambio de tema con un fundido suave y corporativo: una capa del color destino
 * cubre la pantalla con opacidad progresiva, se aplica el tema y la capa se
 * desvanece dejando la nueva apariencia.
 */
export function animateThemeSwitch(nextDark: boolean, apply: () => void): void {
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (animando) return;
  if (reduceMotion || typeof document === 'undefined') {
    apply();
    return;
  }

  animando = true;

  const fade = document.createElement('div');
  fade.className = `theme-fade ${nextDark ? 'is-dark' : 'is-light'}`;
  fade.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fade);

  // Fuerza el reflow para que arranque la transición de opacidad.
  void fade.offsetHeight;
  fade.classList.add('is-in');

  window.setTimeout(() => {
    apply();
    fade.classList.remove('is-in');
    fade.classList.add('is-out');
    window.setTimeout(() => {
      fade.remove();
      animando = false;
    }, 260);
  }, 180);
}
