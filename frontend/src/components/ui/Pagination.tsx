import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';

const PAGE_SIZES = [10, 25, 50];

export interface PaginationProps {
  /** Página actual (1-based) */
  page: number;
  /** Filas por página */
  pageSize: number;
  /** Total de items (modo client-side) */
  total?: number;
  /** Total de páginas (modo server-side; tiene prioridad sobre total) */
  totalPages?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  label?: string;
}

/** Construye la lista de botones numéricos con elipsis: 1 … 4 5 6 … 20 */
function getPageList(current: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, current]);
  if (current - 1 >= 2) pages.add(current - 1);
  if (current + 1 <= totalPages - 1) pages.add(current + 1);
  // Garantizar al menos 3 visibles en los extremos
  if (current === 1) { pages.add(2); pages.add(3); }
  if (current === totalPages) { pages.add(totalPages - 1); pages.add(totalPages - 2); }
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) out.push('…');
    out.push(p);
    prev = p;
  }
  return out;
}

interface HighlightRect {
  left: number;
  width: number;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Barra de paginación numérica reutilizable:
 * selector de filas por página (10/25/50), botones numerados compactos
 * con elipsis y navegación primera/anterior/siguiente/última. Responsive.
 */
export default function Pagination({
  page,
  pageSize,
  total,
  totalPages: totalPagesProp,
  onPageChange,
  onPageSizeChange,
  label = 'registros',
}: PaginationProps) {
  const totalPages = totalPagesProp ?? Math.max(1, Math.ceil((total ?? 0) / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const count = total ?? 0;
  const start = count === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, count);

  const pagesRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const pageRefs = useRef(new Map<number, HTMLButtonElement>());
  const lastRectRef = useRef<HighlightRect | null>(null);
  const lastPageRef = useRef(safePage);
  const pendingStretchRef = useRef<number | null>(null);
  const [highlight, setHighlight] = useState<HighlightRect | null>(null);

  const measure = useCallback(() => {
    const container = pagesRef.current;
    const target = pageRefs.current.get(safePage);
    if (!container || !target) {
      setHighlight(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const next: HighlightRect = {
      left: targetRect.left - containerRect.left,
      width: targetRect.width,
    };

    const previous = lastRectRef.current;
    if (previous && lastPageRef.current !== safePage) {
      // Más distancia recorrida = más estiramiento elástico.
      const distance = Math.abs(previous.left - next.left);
      pendingStretchRef.current = Math.min(0.32, 0.1 + distance / 420);
      lastPageRef.current = safePage;
    }

    lastRectRef.current = next;
    setHighlight((current) =>
      current && current.left === next.left && current.width === next.width ? current : next,
    );
  }, [safePage]);

  useLayoutEffect(() => {
    measure();
  }, [measure, totalPages, pageSize]);

  // Reposiciona si cambia el tamaño de la pantalla o de la botonera.
  useEffect(() => {
    const container = pagesRef.current;
    if (!container) return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  // Estiramiento elástico del resaltado al cambiar de página.
  useEffect(() => {
    const element = highlightRef.current;
    const stretch = pendingStretchRef.current;
    if (!element || !highlight || stretch == null) return;
    pendingStretchRef.current = null;
    if (prefersReducedMotion()) return;

    element.animate(
      [
        { transform: 'scaleX(1)' },
        { transform: `scaleX(${1 + stretch})`, offset: 0.42 },
        { transform: 'scaleX(1)' },
      ],
      {
        duration: 480,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
  }, [highlight]);

  const btnBase =
    'inline-flex h-8 min-w-[32px] px-1.5 items-center justify-center rounded-lg text-xs font-bold transition-all duration-200 active:scale-90 disabled:opacity-35 disabled:pointer-events-none';
  const btnIdle =
    'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 shadow-sm';

  const changePage = (p: number) => {
    if (p < 1 || p > totalPages || p === safePage) return;
    onPageChange(p);
  };

  const registerPage = (p: number) => (element: HTMLButtonElement | null) => {
    if (element) pageRefs.current.set(p, element);
    else pageRefs.current.delete(p);
  };

  return (
    <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3.5 py-3 shadow-sm">
      {/* Selector de filas por página + contador */}
      <div className="flex items-center justify-between sm:justify-start gap-3 flex-wrap">
        {onPageSizeChange && (
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="hidden md:inline">Filas por página</span>
            <span className="md:hidden">Filas</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 py-1.5 pl-2 pr-6 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/60 transition-shadow"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="hidden sm:inline">Mostrando </span>
          <span className="font-black text-slate-700 dark:text-slate-200">{start}–{end}</span>
          <span className="hidden sm:inline"> de </span>
          <span className="sm:hidden"> / </span>
          <span className="font-black text-slate-700 dark:text-slate-200">{count}</span>
          <span className="hidden sm:inline"> {label}</span>
        </p>
      </div>

      {/* Botonera numérica */}
      {totalPages > 1 && (
        <nav className="flex items-center gap-1 overflow-x-auto py-0.5 -mx-0.5 px-0.5" aria-label="Paginación">
          <button
            onClick={() => changePage(1)}
            disabled={safePage === 1}
            title="Primera página"
            aria-label="Ir a la primera página"
            className={`${btnBase} ${btnIdle} hidden lg:inline-flex`}
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => changePage(safePage - 1)}
            disabled={safePage === 1}
            title="Anterior"
            aria-label="Página anterior"
            className={`${btnBase} ${btnIdle}`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div ref={pagesRef} className="relative flex items-center gap-1">
            {highlight && (
              <span
                ref={highlightRef}
                aria-hidden="true"
                className="pagination-highlight pointer-events-none absolute top-0 z-0 h-8 rounded-lg bg-gradient-to-r from-blue-600 to-sky-500 shadow-md shadow-blue-500/30"
                style={{ left: highlight.left, width: highlight.width }}
              />
            )}

            {getPageList(safePage, totalPages).map((p, i) =>
              p === '…' ? (
                <span
                  key={`e-${i}`}
                  className="relative z-10 px-1 text-slate-400 dark:text-slate-500 text-xs font-black select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={p}
                  ref={registerPage(p)}
                  onClick={() => changePage(p)}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={`${btnBase} relative z-10 ${
                    p === safePage ? 'text-white' : btnIdle
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <button
            onClick={() => changePage(safePage + 1)}
            disabled={safePage === totalPages}
            title="Siguiente"
            aria-label="Página siguiente"
            className={`${btnBase} ${btnIdle}`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => changePage(totalPages)}
            disabled={safePage === totalPages}
            title="Última página"
            aria-label="Ir a la última página"
            className={`${btnBase} ${btnIdle} hidden lg:inline-flex`}
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
