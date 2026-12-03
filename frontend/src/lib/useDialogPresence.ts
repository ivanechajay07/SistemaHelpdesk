import { useEffect, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Mantiene un diálogo montado durante su animación de salida.
 * Devuelve `mounted` (renderizar o no) y `closing` (aplicar clase de cierre).
 */
export function useDialogPresence(isOpen: boolean, exitDuration = 190) {
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const delay = prefersReducedMotion() ? 0 : exitDuration;

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setClosing(false);
      return;
    }
    if (!mounted) return;

    setClosing(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isOpen, mounted, delay]);

  return { mounted: mounted || isOpen, closing };
}
