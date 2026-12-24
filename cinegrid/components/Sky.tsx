'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { PatternArt } from '@/components/Art';
import type { Motion } from '@/hooks/useDepth';
import { space } from '@/lib/glyphs';
import { cn } from '@/lib/utils';

/** Devices that should keep the still picture and never download the 3D code. */
function prefersStill(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!nav.connection?.saveData ||
    (nav.hardwareConcurrency || 8) <= 2 ||
    (nav.deviceMemory || 8) <= 2
  );
}

/** The still solar system shows at once; the live one replaces it when the page is idle. */
export default memo(function Sky({ motion }: { motion: React.RefObject<Motion> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (prefersStill()) return;
    let isGone = false;
    let end: (() => void) | undefined;

    const start = async () => {
      try {
        const { startScene } = await import('@/lib/scene');
        if (isGone || !ref.current) return;
        end = startScene({
          canvas: ref.current,
          motion,
          onReady: () => setIsLive(true),
          onGiveUp: () => setIsLive(false),
        });
      } catch {
        // No WebGL, or the code did not arrive: the still picture stays
      }
    };
    // Safari has no requestIdleCallback
    const hasIdle = 'requestIdleCallback' in window;
    const timer = hasIdle ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 800);

    return () => {
      isGone = true;
      if (hasIdle) cancelIdleCallback(timer as number);
      else clearTimeout(timer);
      end?.();
    };
  }, [motion]);

  return (
    <div className={cn('sky', isLive && 'is-live')} aria-hidden>
      <div className="sky-still">
        <PatternArt cols={186} ratio={0.42} pattern={space} />
      </div>
      <canvas ref={ref} className="sky-live" />
    </div>
  );
});
