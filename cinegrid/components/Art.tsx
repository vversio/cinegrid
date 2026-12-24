'use client';

import { memo, useEffect, useRef } from 'react';
import { paint, plot } from '@/lib/glyphs';

interface PatternArtProps {
  /** Characters across */
  cols: number;
  /** Height divided by width */
  ratio: number;
  pattern: (x: number, y: number, i: number) => number;
}

/** Scenery drawn in characters: painted once, then it costs nothing. */
export const PatternArt = memo(function PatternArt({ cols, ratio, pattern }: PatternArtProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) paint(ref.current, plot(cols, ratio, pattern));
  }, [cols, ratio, pattern]);

  return <canvas ref={ref} aria-hidden className="art" />;
});
