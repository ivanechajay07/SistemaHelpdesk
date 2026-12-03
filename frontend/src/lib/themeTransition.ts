let animando = false;
let rastreandoPuntero = false;
let origen = { x: 0, y: 0 };

const rastrearPuntero = () => {
  if (rastreandoPuntero || typeof document === 'undefined') return;
  rastreandoPuntero = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      origen = { x: event.clientX, y: event.clientY };
    },
    { capture: true, passive: true },
  );
};

/**
 * Cambio de tema con un revelado circular corporativo desde el punto donde se
 * hizo clic: la nueva apariencia se expande y luego se funde con la interfaz.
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

  rastrearPuntero();
  animando = true;

  const reveal = document.createElement('div');
  reveal.className = `theme-reveal ${nextDark ? 'is-dark' : 'is-light'}`;
  reveal.style.setProperty('--reveal-x', `${origen.x}px`);
  reveal.style.setProperty('--reveal-y', `${origen.y}px`);
  reveal.setAttribute('aria-hidden', 'true');
  document.body.appendChild(reveal);

  // Fuerza el reflow para que arranque la expansión del círculo.
  void reveal.offsetHeight;
  reveal.classList.add('is-expanding');

  window.setTimeout(() => {
    apply();
    reveal.classList.add('is-fading');
    window.setTimeout(() => {
      reveal.remove();
      animando = false;
    }, 240);
  }, 470);
}
