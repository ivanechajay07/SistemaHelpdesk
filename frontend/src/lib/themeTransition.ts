import { flushSync } from 'react-dom';

/**
 * Cambio de tema con crossfade de toda la vista usando la View Transitions API.
 * El navegador captura una instantánea y la funde en GPU: es fluido incluso en
 * la APK. Si el WebView no la soporta, el cambio se aplica al instante.
 */
export function animateThemeSwitch(_nextDark: boolean, apply: () => void): void {
  const reduceMotion =
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || typeof document === 'undefined') {
    apply();
    return;
  }

  if (typeof document.startViewTransition !== 'function') {
    apply();
    return;
  }

  document.startViewTransition(() => {
    // flushSync garantiza que React pinte el nuevo tema antes de la captura.
    flushSync(() => apply());
  });
}
