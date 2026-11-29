import { useCallback, useEffect, useRef, useState } from 'react';

export interface TouchDragGhost {
  id: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  x: number;
  y: number;
  width: number;
  offsetX: number;
  offsetY: number;
}

interface UseTouchBoardDragOptions {
  boardRef: React.RefObject<HTMLDivElement | null>;
  onDrop: (itemId: string, targetColKey: string) => void;
  longPressMs?: number;
}

const MOVE_CANCEL_PX = 9;
const EDGE_ZONE_PX = 64;

/**
 * Trello-style Mobile Touch Long-Press Drag & Drop with Edge Auto-Scroll.
 * - Quick tap/swipe: 100% native browser scrolling & click
 * - Hold ~260ms: lifts card as floating ghost, highlights target [data-drop-col], auto-scrolls board edges
 */
export function useTouchBoardDrag({
  boardRef,
  onDrop,
  longPressMs = 260,
}: UseTouchBoardDragOptions) {
  const [ghost, setGhost] = useState<TouchDragGhost | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  const timerRef = useRef<number | null>(null);
  const activeGhostRef = useRef<TouchDragGhost | null>(null);
  const overColRef = useRef<string | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopAutoScroll = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const detectDropColumn = useCallback((clientX: number, clientY: number): string | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const col = (el as HTMLElement).closest?.('[data-drop-col]') as HTMLElement | null;
      if (col?.dataset.dropCol) {
        return col.dataset.dropCol;
      }
    }
    return null;
  }, []);

  const startAutoScrollLoop = useCallback(() => {
    stopAutoScroll();
    const tick = () => {
      if (!activeGhostRef.current) return;
      const board = boardRef.current;
      if (board) {
        const rect = board.getBoundingClientRect();
        const px = pointerPosRef.current.x;
        if (px < rect.left + EDGE_ZONE_PX) {
          const intensity = Math.max(0.25, (rect.left + EDGE_ZONE_PX - px) / EDGE_ZONE_PX);
          board.scrollLeft -= Math.round(6 + intensity * 10);
          const col = detectDropColumn(pointerPosRef.current.x, pointerPosRef.current.y);
          if (col !== overColRef.current) {
            overColRef.current = col;
            setOverCol(col);
          }
        } else if (px > rect.right - EDGE_ZONE_PX) {
          const intensity = Math.max(0.25, (px - (rect.right - EDGE_ZONE_PX)) / EDGE_ZONE_PX);
          board.scrollLeft += Math.round(6 + intensity * 10);
          const col = detectDropColumn(pointerPosRef.current.x, pointerPosRef.current.y);
          if (col !== overColRef.current) {
            overColRef.current = col;
            setOverCol(col);
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [boardRef, detectDropColumn]);

  const finishDrag = useCallback((commitDrop: boolean) => {
    clearTimer();
    stopAutoScroll();
    const current = activeGhostRef.current;
    const targetCol = overColRef.current;
    if (current) {
      suppressClickUntilRef.current = Date.now() + 350;
      if (commitDrop && targetCol) {
        onDropRef.current(current.id, targetCol);
      }
    }
    activeGhostRef.current = null;
    overColRef.current = null;
    setGhost(null);
    setOverCol(null);
  }, []);

  // Global non-passive touch listeners so active drag smoothly locks native scroll
  useEffect(() => {
    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      pointerPosRef.current = { x: t.clientX, y: t.clientY };

      // If waiting for long-press and finger moved, cancel long-press so native scroll wins
      if (!activeGhostRef.current) {
        const dx = t.clientX - startPosRef.current.x;
        const dy = t.clientY - startPosRef.current.y;
        if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
          clearTimer();
        }
        return;
      }

      // Actively dragging: prevent page scroll & move floating ghost
      e.preventDefault();
      const updated: TouchDragGhost = {
        ...activeGhostRef.current,
        x: t.clientX - activeGhostRef.current.offsetX,
        y: t.clientY - activeGhostRef.current.offsetY,
      };
      activeGhostRef.current = updated;
      setGhost(updated);

      const col = detectDropColumn(t.clientX, t.clientY);
      if (col !== overColRef.current) {
        overColRef.current = col;
        setOverCol(col);
      }
    };

    const handleTouchEnd = () => {
      if (activeGhostRef.current) {
        finishDrag(true);
      } else {
        clearTimer();
      }
    };

    const handleTouchCancel = () => {
      finishDrag(false);
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchCancel);
    return () => {
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchCancel);
      clearTimer();
      stopAutoScroll();
    };
  }, [detectDropColumn, finishDrag]);

  const handleCardTouchStart = useCallback(
    (
      e: React.TouchEvent<HTMLElement>,
      meta: { id: string; title: string; subtitle?: string; accentColor?: string }
    ) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement;
      // Don't start drag when tapping interactive controls inside the card
      if (target.closest('button, select, input, textarea, a')) return;

      const touch = e.touches[0];
      const rect = e.currentTarget.getBoundingClientRect();
      startPosRef.current = { x: touch.clientX, y: touch.clientY };
      pointerPosRef.current = { x: touch.clientX, y: touch.clientY };
      const offsetX = touch.clientX - rect.left;
      const offsetY = touch.clientY - rect.top;

      clearTimer();
      timerRef.current = window.setTimeout(() => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
        const initialGhost: TouchDragGhost = {
          id: meta.id,
          title: meta.title,
          subtitle: meta.subtitle,
          accentColor: meta.accentColor,
          x: pointerPosRef.current.x - offsetX,
          y: pointerPosRef.current.y - offsetY,
          width: Math.min(rect.width, 300),
          offsetX,
          offsetY,
        };
        activeGhostRef.current = initialGhost;
        setGhost(initialGhost);

        const col = detectDropColumn(pointerPosRef.current.x, pointerPosRef.current.y);
        overColRef.current = col;
        setOverCol(col);
        startAutoScrollLoop();
      }, longPressMs);
    },
    [detectDropColumn, longPressMs, startAutoScrollLoop]
  );

  const shouldSuppressClick = useCallback(() => Date.now() < suppressClickUntilRef.current, []);

  return {
    touchGhost: ghost,
    touchOverCol: overCol,
    touchDraggingId: ghost?.id ?? null,
    handleCardTouchStart,
    shouldSuppressClick,
  };
}
