'use client';

import { memo, useEffect, useRef } from 'react';
import { loadPoster, paint, plot, plotText, type Grid, type RenderMode } from '@/lib/glyphs';
import { prefersCalm, useArtPrefs } from '@/lib/prefs';
import { cn } from '@/lib/utils';

interface PosterArtProps {
  path: string | null;
  title: string;
  /** Characters across. More is sharper and slower. */
  cols?: number;
  /** Height divided by width */
  ratio?: number;
  /** Resolve out of static when the picture changes */
  tuneIn?: boolean;
  className?: string;
}

const TUNE_MS = 520;

/** A poster drawn in characters or dots. Off-screen canvases give their memory back. */
export const PosterArt = memo(function PosterArt({
  path,
  title,
  cols = 48,
  ratio = 1.5,
  tuneIn = false,
  className,
}: PosterArtProps) {
  const { mode, ink } = useArtPrefs();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let visible = false;
    let frame = 0;

    const show = (grid: Grid) => {
      const color = grid.color ? ink : 'thermal';
      if (!tuneIn || prefersCalm()) {
        paint(canvas, grid, mode, color);
        return;
      }
      const start = performance.now();
      let last = 0;
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / TUNE_MS);
        if (now - last > 40 || progress === 1) {
          last = now;
          paint(canvas, grid, mode, color, progress);
        }
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    const draw = async () => {
      let grid: Grid;
      try {
        if (!path) throw new Error('No poster');
        grid = await loadPoster(path, cols, ratio, mode);
      } catch {
        await document.fonts.ready;
        grid = plotText(title.slice(0, 1).toUpperCase(), cols, ratio, mode);
      }
      if (visible) show(grid);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting === visible) return;
        visible = entry.isIntersecting;
        if (visible) {
          draw();
        } else {
          cancelAnimationFrame(frame);
          canvas.width = canvas.height = 0;
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(canvas);

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [path, title, cols, ratio, tuneIn, mode, ink]);

  return <canvas ref={ref} aria-hidden className={cn('art', className)} />;
});

interface PatternArtProps {
  cols: number;
  ratio: number;
  mode?: RenderMode;
  /** Either lettering or a function of position */
  text?: string;
  pattern?: (x: number, y: number, i: number) => number;
  className?: string;
}

/** Generated black-on-clear artwork: painted once, then it costs nothing. */
export const PatternArt = memo(function PatternArt({
  cols,
  ratio,
  mode = 'dots',
  text,
  pattern,
  className,
}: PatternArtProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (!live || !ref.current) return;
      const grid = text !== undefined ? plotText(text, cols, ratio, mode) : pattern && plot(cols, ratio, mode, pattern);
      if (grid) paint(ref.current, grid, mode, 'ink');
    });
    return () => {
      live = false;
    };
  }, [cols, ratio, mode, text, pattern]);

  return <canvas ref={ref} aria-hidden className={cn('art', className)} />;
});
