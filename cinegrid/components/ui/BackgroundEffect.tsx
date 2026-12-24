'use client';

import { useEffect, useRef } from 'react';

/** Full-bleed liquid glass loop. Holds on the poster frame for reduced motion. */
export default function BackgroundEffect() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      videoRef.current?.pause();
    }
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        src="/liquid-glass.mp4"
        poster="/liquid-glass.jpg"
        autoPlay
        muted
        loop
        playsInline
      />
      {/* Settles the lower half so the sheet reads as resting in shadow */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-black/70" />
    </div>
  );
}
