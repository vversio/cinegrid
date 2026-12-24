'use client';

import { useEffect, useRef } from 'react';

/** Where the visitor is pointing and how far the carousel has turned. */
export interface Motion {
  /** Pointer from the middle of the scene, -1 to 1 */
  x: number;
  y: number;
  /** Pointer in pixels from the top left */
  px: number;
  py: number;
  isOver: boolean;
  /** Carousel position; fractions while dragging */
  turn: number;
}

/**
 * Tracks a mouse over `ref` for the 3D scene, and eases it into the CSS
 * variables --px and --py so the page layers can shift with it. The easing
 * loop stops as soon as everything has settled.
 */
export function useDepth(ref: React.RefObject<HTMLElement | null>, turn: number) {
  const motion = useRef<Motion>({ x: 0, y: 0, px: 0, py: 0, isOver: false, turn });

  useEffect(() => {
    motion.current.turn = turn;
  }, [turn]);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const m = motion.current;
    let x = 0;
    let y = 0;
    let frame = 0;

    const settle = () => {
      x += (m.x - x) * 0.12;
      y += (m.y - y) * 0.12;
      const isDone = Math.abs(m.x - x) + Math.abs(m.y - y) < 0.002;
      el.style.setProperty('--px', x.toFixed(4));
      el.style.setProperty('--py', y.toFixed(4));
      frame = isDone ? 0 : requestAnimationFrame(settle);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(settle);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      m.px = e.clientX - box.left;
      m.py = e.clientY - box.top;
      m.x = (m.px / box.width) * 2 - 1;
      m.y = (m.py / box.height) * 2 - 1;
      m.isOver = true;
      wake();
    };
    const onLeave = () => {
      m.x = m.y = 0;
      m.isOver = false;
      wake();
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref]);

  return motion;
}
