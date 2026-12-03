let limpiarTimer: number | null = null;

/**
 * Cambio de tema con transición de colores nativa y sutil (sin capas que
 * oscurezcan la interfaz). Se activa una clase temporal que interpola fondos,
 * bordes, textos e iconos durante ~240 ms y luego se retira.
 */
export function animateThemeSwitch(_nextDark: boolean, apply: () => void): void {
  const reduceMotion =
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || typeof document === 'undefined') {
    apply();
    return;
  }

  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  // Asegura que el navegador registre los colores actuales antes del cambio.
  void root.offsetHeight;

  requestAnimationFrame(() => {
    apply();
    if (limpiarTimer) window.clearTimeout(limpiarTimer);
    limpiarTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      limpiarTimer = null;
    }, 280);
  });
}
