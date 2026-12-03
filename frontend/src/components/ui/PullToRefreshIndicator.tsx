import { useId, useSyncExternalStore } from 'react';
import type { PullStore } from '../../lib/usePullToRefresh';

interface PullToRefreshIndicatorProps {
  store: PullStore;
  threshold: number;
}

/**
 * Indicador circular de "desliza para actualizar": el agua sube con una ola
 * mientras jalas y, al soltar, el círculo sigue meciéndose hasta terminar.
 */
export default function PullToRefreshIndicator({
  store,
  threshold,
}: PullToRefreshIndicatorProps) {
  const { pull, refreshing } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ptr-clip-${uid}`;
  const gradientId = `ptr-grad-${uid}`;

  const progress = refreshing ? 0.94 : Math.min(1, Math.max(0, pull / threshold));
  const levelY = 59 - progress * 54;
  const amplitude = refreshing ? 4.4 : 2.4 + progress * 2.2;

  // Ola con período de 64 unidades: al desplazarse -64px el ciclo es continuo.
  const wavePath = (offset: number) => {
    let d = `M -64 ${levelY + offset}`;
    let index = 0;
    for (let x = -64; x < 128; x += 32) {
      const direction = index % 2 === 0 ? -1 : 1;
      d += ` Q ${x + 16} ${levelY + offset + direction * amplitude} ${x + 32} ${levelY + offset}`;
      index += 1;
    }
    return `${d} L 128 64 L -64 64 Z`;
  };

  const label = refreshing
    ? 'Actualizando…'
    : pull >= threshold
      ? 'Suelta para actualizar'
      : 'Desliza para actualizar';

  return (
    <div
      className={`flex shrink-0 flex-col items-center gap-1.5 transition-opacity duration-200 ${
        pull > 0 || refreshing ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        transform: `translateY(${refreshing ? 12 : Math.min(46, Math.max(6, pull * 0.55))}px)`,
        transition:
          pull === 0 || refreshing
            ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease'
            : 'opacity 120ms ease',
      }}
      aria-live="polite"
    >
      <svg
        viewBox="0 0 64 64"
        width={56}
        height={56}
        role="img"
        aria-label={label}
        className={`ptr-indicator h-14 w-14 shrink-0 ${refreshing ? 'ptr-indicator-refreshing' : ''}`}
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="32" cy="32" r="27" />
          </clipPath>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ptr-water-top, #38bdf8)" />
            <stop offset="100%" stopColor="var(--ptr-water-bottom, #2563eb)" />
          </linearGradient>
        </defs>

        <circle className="ptr-shell" cx="32" cy="32" r="28.5" strokeWidth="2" />

        <g clipPath={`url(#${clipId})`}>
          {progress > 0.015 && (
            <>
              <path
                className="ptr-wave ptr-wave-back"
                d={wavePath(1.8)}
                fill="var(--ptr-water-back, #7dd3fc)"
                opacity="0.55"
              />
              <path className="ptr-wave" d={wavePath(0)} fill={`url(#${gradientId})`} />
            </>
          )}
          <circle className="ptr-shine" cx="23" cy="19" r="6.5" />
        </g>
      </svg>

      <span className="ptr-label">{label}</span>
    </div>
  );
}
