import { useSyncExternalStore } from 'react';
import type { Ink, RenderMode } from './glyphs';

/** How pictures are drawn. Shared by every canvas and remembered per device. */
export interface ArtPrefs {
  mode: RenderMode;
  ink: Exclude<Ink, 'ink'>;
}

const KEY = 'cinegrid-art';
const DEFAULTS: ArtPrefs = { mode: 'ascii', ink: 'thermal' };
const listeners = new Set<() => void>();
let current: ArtPrefs | null = null;

function read(): ArtPrefs {
  if (!current) {
    current = DEFAULTS;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      current = {
        mode: saved.mode === 'dots' ? 'dots' : 'ascii',
        ink: saved.ink === 'source' ? 'source' : 'thermal',
      };
    } catch {}
  }
  return current;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const useArtPrefs = () => useSyncExternalStore(subscribe, read, () => DEFAULTS);

export function setArtPrefs(next: Partial<ArtPrefs>) {
  current = { ...read(), ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  listeners.forEach((fn) => fn());
}

/** True when the device or its owner would rather skip animation. */
export function prefersCalm(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (nav.hardwareConcurrency || 8) <= 4 ||
    !!nav.connection?.saveData
  );
}
