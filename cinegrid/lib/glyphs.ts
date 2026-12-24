/**
 * Draws the ASCII scenery around the page.
 *
 * A picture is a small grid of brightness values. Each cell is stamped from a
 * pre-drawn strip of tiles (one per brightness step), so painting a scene is a
 * few thousand drawImage calls and no text layout.
 */

export interface Grid {
  cols: number;
  rows: number;
  /** 0-1 per cell */
  lum: Float32Array;
}

export const RAMP = ' .,:;+i1tfLCG08@';
export const GLYPH_LEVELS = RAMP.length;
const TILE_W = 8;
const TILE_H = 13;

/** Dark to bright: plum through dusty rose to cream. */
export const PALETTE = [
  [11, 9, 12],
  [42, 24, 50],
  [88, 50, 84],
  [142, 90, 110],
  [198, 154, 148],
  [242, 224, 204],
];

function shade(t: number, dim = 1): string {
  const x = Math.min(0.9999, Math.max(0, t)) * (PALETTE.length - 1);
  const i = Math.floor(x);
  const [a, b] = [PALETTE[i], PALETTE[i + 1]];
  return `rgb(${a.map((v, k) => Math.round((v + (b[k] - v) * (x - i)) * dim)).join(',')})`;
}

let tiles: HTMLCanvasElement | undefined;

function getTiles(): HTMLCanvasElement {
  if (tiles) return tiles;
  tiles = document.createElement('canvas');
  tiles.width = TILE_W * GLYPH_LEVELS;
  tiles.height = TILE_H;
  const ctx = tiles.getContext('2d')!;
  ctx.font = '700 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i < GLYPH_LEVELS; i++) {
    const t = i / (GLYPH_LEVELS - 1);
    // Faint marks stay on clear ground, brighter ones glow a little
    if (t > 0.35) {
      ctx.fillStyle = shade(t * 0.8, 0.42);
      ctx.fillRect(i * TILE_W, 0, TILE_W, TILE_H);
    }
    ctx.fillStyle = shade(0.22 + t * 0.74);
    ctx.fillText(RAMP[i], i * TILE_W + TILE_W / 2, TILE_H / 2 + 0.5);
  }
  return tiles;
}

export function paint(canvas: HTMLCanvasElement, { cols, rows, lum }: Grid) {
  canvas.width = cols * TILE_W;
  canvas.height = rows * TILE_H;
  const ctx = canvas.getContext('2d')!;
  const strip = getTiles();
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      const level = Math.round(lum[i] * (GLYPH_LEVELS - 1));
      if (level > 0) {
        ctx.drawImage(strip, level * TILE_W, 0, TILE_W, TILE_H, x * TILE_W, y * TILE_H, TILE_W, TILE_H);
      }
    }
  }
}

/** Builds a grid from a function of position (x in 0-1, y in 0-ratio). */
export function plot(cols: number, ratio: number, fn: (x: number, y: number, i: number) => number): Grid {
  const rows = Math.round((cols * ratio * TILE_W) / TILE_H);
  const lum = new Float32Array(cols * rows);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      lum[i] = Math.min(1, Math.max(0, fn((x + 0.5) / cols, ((y + 0.5) / rows) * ratio, i)));
    }
  }
  return { cols, rows, lum };
}

/** Stable pseudo-random value for a cell. */
export function noise(i: number): number {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Lit from the upper left. dx and dy are in planet radii, inside the disc. */
function sphere(dx: number, dy: number, bands: number): number {
  const light = -dx * 0.6 - dy * 0.5 + Math.sqrt(1 - dx * dx - dy * dy) * 0.62;
  return 0.1 + Math.max(0, light) * 0.88 + Math.sin((dy * 0.94 + dx * 0.34) * bands) * 0.05;
}

const MOONS = [
  { x: 0.085, y: 0.235, r: 0.05, bands: 0 },
  { x: 0.185, y: 0.075, r: 0.014, bands: 0 },
];

/** Solar system behind the carousel: a ringed planet to the right, moons to the left. */
export function space(x: number, y: number, i: number): number {
  const r = 0.118;
  const dx = (x - 0.86) / r;
  const dy = (y - 0.17) / r;
  const d2 = dx * dx + dy * dy;
  const u = dx * 0.94 - dy * 0.34;
  const v = dx * 0.34 + dy * 0.94;
  const e = Math.hypot(u / 2.1, v / 0.55);
  const inRing = e > 0.7 && e < 1 && !(e > 0.86 && e < 0.89);
  if (inRing && (v > 0 || d2 > 1)) return 0.5 + 0.18 * Math.sin(e * 60) + noise(i) * 0.1;
  if (d2 < 1) return sphere(dx, dy, 15) + (noise(i) - 0.5) * 0.08;

  for (const moon of MOONS) {
    const mx = (x - moon.x) / moon.r;
    const my = (y - moon.y) / moon.r;
    if (mx * mx + my * my < 1) return sphere(mx, my, moon.bands) + (noise(i) - 0.5) * 0.1;
  }

  const n = noise(i);
  // Stars stay small and dim so they never read as lettering
  if (n > 0.988) return 0.06 + noise(i + 7) * 0.28;
  const dust = 0.42 - Math.sqrt(d2) * 0.12;
  return n < dust ? 0.14 : 0;
}

/** The curved edge of a planet, for the foot of the page. */
export function horizon(x: number, y: number, i: number): number {
  const depth = y - 0.035 - (x - 0.5) ** 2 * 0.2;
  if (depth < 0) return noise(i) > 0.985 ? 0.2 : 0;
  return 0.95 - depth * 11 + (noise(i) - 0.5) * 0.16;
}
