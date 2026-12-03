let animando = false;

/**
 * Cambio de tema con efecto de cortina: la nueva apariencia cae desde arriba
 * con el sol/luna, y al cubrir la pantalla se aplica el tema.
 */
export function animateThemeSwitch(nextDark: boolean, apply: () => void): void {
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (animando) return;
  if (reduceMotion) {
    apply();
    return;
  }

  animando = true;
  const curtain = document.createElement('div');
  curtain.className = `theme-curtain ${nextDark ? 'is-dark' : 'is-light'}`;
  curtain.setAttribute('aria-hidden', 'true');

  const orb = document.createElement('span');
  orb.className = 'theme-curtain-orb';
  curtain.appendChild(orb);
  document.body.appendChild(curtain);

  // Fuerza el reflow para que arranque la transición de la cortina.
  void curtain.offsetHeight;
  curtain.classList.add('is-falling');

  window.setTimeout(() => {
    apply();
    curtain.classList.add('is-revealing');
    window.setTimeout(() => {
      curtain.remove();
      animando = false;
    }, 620);
  }, 470);
}
