import React, { useRef, useState } from 'react';

interface SwipeToDeleteProps {
  onDelete: () => void;
  children: React.ReactNode;
  className?: string;
}

const ACTION_WIDTH = 96;
const THRESHOLD = 54;
const COLLAPSE_DELAY = 180;
const REMOVE_DELAY = 380;

/**
 * Fila con acción de deslizar para eliminar. Al arrastrar se revela la papelera,
 * la tapa se abre y, al confirmar, la barra roja se cierra hasta desaparecer.
 * Funciona con dedo (APK) y con ratón (web).
 */
export default function SwipeToDelete({ onDelete, children, className = '' }: SwipeToDeleteProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const activeRef = useRef(false);
  const axisRef = useRef<'x' | 'y' | null>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const offsetRef = useRef(0);
  const didSwipeRef = useRef(false);

  const updateOffset = (value: number) => {
    offsetRef.current = value;
    setOffset(value);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (deleting) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    activeRef.current = true;
    axisRef.current = null;
    didSwipeRef.current = false;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!activeRef.current) return;

    const dx = event.clientX - startXRef.current;
    const dy = event.clientY - startYRef.current;

    if (!axisRef.current) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      axisRef.current = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
      if (axisRef.current === 'y') {
        activeRef.current = false;
        setDragging(false);
        return;
      }
    }

    if (axisRef.current !== 'x') return;

    didSwipeRef.current = true;
    if (event.cancelable) event.preventDefault();

    // Resistencia suave después de revelar toda la acción.
    const raw = dx < -ACTION_WIDTH ? -ACTION_WIDTH + (dx + ACTION_WIDTH) * 0.22 : dx;
    updateOffset(Math.max(-ACTION_WIDTH * 1.12, Math.min(0, raw)));
  };

  const finishGesture = () => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setDragging(false);

    const current = offsetRef.current;
    if (axisRef.current === 'x' && current <= -THRESHOLD) {
      setDeleting(true);
      updateOffset(-1000);
      window.setTimeout(() => setCollapsed(true), COLLAPSE_DELAY);
      window.setTimeout(onDelete, REMOVE_DELAY);
    } else {
      updateOffset(0);
    }
    axisRef.current = null;
  };

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (didSwipeRef.current) {
      event.preventDefault();
      event.stopPropagation();
      didSwipeRef.current = false;
      return;
    }
    if (offsetRef.current < 0) {
      event.preventDefault();
      event.stopPropagation();
      updateOffset(0);
    }
  };

  const armed = offset < -THRESHOLD;

  return (
    <div
      className={`swipe-delete-row relative overflow-hidden ${deleting ? 'is-deleting' : ''} ${
        collapsed ? 'is-collapsed' : ''
      } ${armed ? 'is-armed' : ''} ${className}`}
      style={{
        maxHeight: collapsed ? 0 : 260,
        transition: 'max-height 180ms ease, opacity 180ms ease',
      }}
      onClickCapture={onClickCapture}
    >
      <div className="swipe-delete-action absolute inset-y-0 right-0 flex w-24 items-center justify-center bg-gradient-to-l from-red-600 to-rose-500 text-white">
        <div className="flex flex-col items-center gap-0.5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <g className="swipe-delete-lid">
              <path d="M4 6h16" />
              <path d="M9 6V4h6v2" />
            </g>
            <path d="M6 6l1 14h10l1-14" />
            <path d="M10 11v6M14 11v6" />
          </svg>
          <span className="text-[9px] font-black uppercase tracking-wider">Eliminar</span>
        </div>
      </div>

      <div
        className="relative bg-white dark:bg-slate-900"
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging ? 'none' : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          touchAction: 'pan-y',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
      >
        {children}
      </div>
    </div>
  );
}
