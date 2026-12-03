import { useCallback, useEffect, useRef, type RefObject } from 'react';

interface Options {
  /** Distancia (px) para disparar la actualización. */
  threshold?: number;
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
}

export interface PullSnapshot {
  pull: number;
  refreshing: boolean;
}

/**
 * Estado externo del gesto: así solo el indicador se vuelve a renderizar en
 * cada movimiento del dedo, y no toda la pantalla.
 */
export interface PullStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PullSnapshot;
  setPull: (value: number) => void;
  setRefreshing: (value: boolean) => void;
}

const createPullStore = (): PullStore => {
  let snapshot: PullSnapshot = { pull: 0, refreshing: false };
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    setPull: (pull) => {
      if (snapshot.pull === pull) return;
      snapshot = { ...snapshot, pull };
      emit();
    },
    setRefreshing: (refreshing) => {
      if (snapshot.refreshing === refreshing) return;
      snapshot = { ...snapshot, refreshing };
      emit();
    },
  };
};

/**
 * Deslizar hacia abajo en la parte superior para actualizar (estilo app móvil).
 * Solo actúa con un dedo, en el borde superior del contenedor y sin desplazar
 * el contenido hacia arriba.
 */
export function usePullToRefresh(
  ref: RefObject<HTMLElement | null>,
  { threshold = 72, onRefresh, disabled = false }: Options,
) {
  const storeRef = useRef<PullStore | null>(null);
  if (!storeRef.current) storeRef.current = createPullStore();
  const store = storeRef.current;

  const pullRef = useRef(0);
  const refreshingRef = useRef(false);

  const updatePull = useCallback(
    (value: number) => {
      pullRef.current = value;
      store.setPull(value);
    },
    [store],
  );

  useEffect(() => {
    const element = ref.current;
    if (!element || disabled) return;

    let startY = 0;
    let startX = 0;
    let tracking = false;

    const onTouchStart = (event: TouchEvent) => {
      if (refreshingRef.current || element.scrollTop > 0 || event.touches.length !== 1) {
        return;
      }
      // Con un diálogo abierto el body bloquea el scroll: no iniciar el gesto.
      if (document.body.style.overflow === 'hidden') return;
      // No interferir con modales, formularios ni paneles flotantes abiertos.
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('[role="dialog"], [aria-modal="true"], .modal-safe, [data-no-pull]')
      ) {
        return;
      }
      startY = event.touches[0].clientY;
      startX = event.touches[0].clientX;
      tracking = true;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking || event.touches.length !== 1) return;
      const dy = event.touches[0].clientY - startY;
      const dx = Math.abs(event.touches[0].clientX - startX);

      // Hacia arriba, desplazamiento horizontal o la página ya se movió: cancelar.
      if (dy <= 0 || dx > Math.abs(dy) / 1.4 || element.scrollTop > 0) {
        tracking = false;
        updatePull(0);
        return;
      }

      event.preventDefault();
      // Resistencia progresiva para que se sienta natural.
      const value = Math.min(threshold * 1.6, dy * 0.55);
      updatePull(value);
    };

    const finish = async () => {
      if (!tracking) return;
      tracking = false;

      if (pullRef.current >= threshold && !refreshingRef.current) {
        refreshingRef.current = true;
        store.setRefreshing(true);
        updatePull(threshold);
        try {
          await onRefresh();
        } finally {
          refreshingRef.current = false;
          store.setRefreshing(false);
          updatePull(0);
        }
      } else {
        updatePull(0);
      }
    };

    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', finish);
    element.addEventListener('touchcancel', finish);
    return () => {
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', finish);
      element.removeEventListener('touchcancel', finish);
    };
  }, [ref, threshold, onRefresh, disabled, updatePull, store]);

  return { store, threshold };
}
