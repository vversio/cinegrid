/**
 * The drawing engine behind every picture on the site.
 *
 * A picture is a small grid of brightness values. Each cell is stamped from a
 * pre-drawn strip of tiles (one per brightness step), so painting a poster is a
 * few thousand drawImage calls and no text layout.
 */

export type RenderMode = 'ascii' | 'dots';
/** thermal: heat-mapped. source: the poster's own colors. ink: black marks on clear. */
export type Ink = 'thermal' | 'source' | 'ink';

export interface Grid {
  cols: number;
  rows: number;
  /** 0-1 per cell */
  lum: Float32Array;
  /** Tiny color version of the picture, used by the source ink */
  color?: HTMLCanvasElement;
}

const RAMP = ' .,:;+i1tfLCG08@';
const LEVELS = RAMP.length;
const TILE_W = 8;
const tileHeight = (mode: RenderMode) => (mode === 'ascii' ? 13 : 8);

const THERMAL = [
  [9, 7, 11],
  [44, 13, 51],
  [143, 21, 70],
  [232, 67, 42],
  [255, 138, 52],
  [255, 226, 176],
];

function thermal(t: number, dim = 1): string {
  const x = Math.min(0.9999, Math.max(0, t)) * (THERMAL.length - 1);
  const i = Math.floor(x);
  const [a, b] = [THERMAL[i], THERMAL[i + 1]];
  return `rgb(${a.map((v, k) => Math.round((v + (b[k] - v) * (x - i)) * dim)).join(',')})`;
}

const tileCache = new Map<string, HTMLCanvasElement>();

function getTiles(mode: RenderMode, ink: Ink): HTMLCanvasElement {
  const key = mode + ink;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const h = tileHeight(mode);
  const strip = document.createElement('canvas');
  strip.width = TILE_W * LEVELS;
  strip.height = h;
  const ctx = strip.getContext('2d')!;
  ctx.font = '700 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < LEVELS; i++) {
    const t = i / (LEVELS - 1);
    const x = i * TILE_W;
    if (ink === 'thermal') {
      ctx.fillStyle = thermal(t * 0.92, 0.5);
      ctx.fillRect(x, 0, TILE_W, h);
    }
    ctx.fillStyle = ink === 'thermal' ? thermal(0.12 + t * 0.88) : ink === 'ink' ? '#0b090c' : '#fff';
    if (mode === 'ascii') {
      ctx.fillText(RAMP[i], x + TILE_W / 2, h / 2 + 0.5);
    } else if (i > 0) {
      ctx.beginPath();
      ctx.arc(x + TILE_W / 2, h / 2, 0.7 + t * 3.5, 0, 7);
      ctx.fill();
    }
  }
  tileCache.set(key, strip);
  return strip;
}

/** Rows needed for a picture of the given height/width ratio. */
export function rowsFor(cols: number, ratio: number, mode: RenderMode): number {
  return Math.round((cols * ratio * TILE_W) / tileHeight(mode));
}

/** `reveal` below 1 leaves the remaining cells as static, for the tuning-in effect. */
export function paint(canvas: HTMLCanvasElement, grid: Grid, mode: RenderMode, ink: Ink, reveal = 1) {
  const { cols, rows, lum, color } = grid;
  const h = tileHeight(mode);
  const width = cols * TILE_W;
  const height = rows * h;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);
  const tiles = getTiles(mode, ink);

  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      let level = Math.round(lum[i] * (LEVELS - 1));
      if (reveal < 1 && noise(i) > reveal) level = Math.floor(Math.random() * 5);
      if (level > 0 || ink === 'thermal') {
        ctx.drawImage(tiles, level * TILE_W, 0, TILE_W, h, x * TILE_W, y * h, TILE_W, h);
      }
    }
  }

  if (ink === 'source' && color) {
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(color, 0, 0, width, height);
    // A darkened wash behind the marks keeps the picture readable
    ctx.globalCompositeOperation = 'destination-over';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(color, 0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b090c';
    ctx.fillRect(0, 0, width, height);
  }
}

/** Stable pseudo-random value for a cell. */
export function noise(i: number): number {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

/** The same grid as plain characters, for copying. */
export function toText({ cols, rows, lum }: Grid): string {
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) line += RAMP[Math.round(lum[y * cols + x] * (LEVELS - 1))];
    lines.push(line.trimEnd());
  }
  return lines.join('\n');
}

function smallCanvas(cols: number, rows: number) {
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  return { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true })! };
}

/**
 * Posters are fetched as thumbnails through the site's own image route, which
 * keeps them tiny and lets the canvas read their pixels.
 */
function thumbnailUrl(path: string, cols: number) {
  const [source, width] = cols > 60 ? ['w342', 256] : ['w92', 96];
  const url = `https://image.tmdb.org/t/p/${source}/${path.replace(/^\//, '')}`;
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
}

const gridCache = new Map<string, Promise<Grid>>();

export function loadPoster(path: string, cols: number, ratio: number, mode: RenderMode): Promise<Grid> {
  const key = `${path}|${cols}|${ratio}|${mode}`;
  let grid = gridCache.get(key);
  if (!grid) {
    grid = readPoster(path, cols, rowsFor(cols, ratio, mode), ratio);
    grid.catch(() => gridCache.delete(key));
    gridCache.set(key, grid);
  }
  return grid;
}

async function readPoster(path: string, cols: number, rows: number, ratio: number): Promise<Grid> {
  const img = new Image();
  img.src = thumbnailUrl(path, cols);
  await img.decode();

  const { canvas, ctx } = smallCanvas(cols, rows);
  // Cover crop, biased to the top where faces usually are
  const w = Math.min(img.naturalWidth, img.naturalHeight / ratio);
  const h = w * ratio;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.naturalWidth - w) / 2, (img.naturalHeight - h) * 0.25, w, h, 0, 0, cols, rows);

  const { data } = ctx.getImageData(0, 0, cols, rows);
  const lum = new Float32Array(cols * rows);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
  }
  // Stretch contrast so dark posters still use the whole ramp
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(sorted.length * 0.04)];
  const span = Math.max(0.12, sorted[Math.floor(sorted.length * 0.97)] - lo);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / span)), 0.9);
  }
  return { cols, rows, lum, color: canvas };
}

/** Builds a grid from a function of position (x and y in 0-1, y scaled by ratio). */
export function plot(cols: number, ratio: number, mode: RenderMode, fn: (x: number, y: number, i: number) => number): Grid {
  const rows = rowsFor(cols, ratio, mode);
  const lum = new Float32Array(cols * rows);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      lum[i] = Math.min(1, Math.max(0, fn((x + 0.5) / cols, ((y + 0.5) / rows) * ratio, i)));
    }
  }
  return { cols, rows, lum };
}

/** Large lettering with a soft halo, so it reads as dots condensing into a number. */
export function plotText(text: string, cols: number, ratio: number, mode: RenderMode): Grid {
  const rows = rowsFor(cols, ratio, mode);
  const family = getComputedStyle(document.body).fontFamily;
  const { canvas, ctx } = smallCanvas(cols, rows);
  // Cells are not square in ascii mode, so draw in square units and squash
  const squash = rows / (cols * ratio);
  ctx.setTransform(1, 0, 0, squash, 0, 0);
  ctx.font = `900 100px ${family}`;
  const box = ctx.measureText(text);
  const size = Math.min((cols * 0.9 * 100) / box.width, cols * ratio * 1.12);
  ctx.font = `900 ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cols / 2, (cols * ratio) / 2 + size * 0.05);

  const halo = smallCanvas(Math.ceil(cols / 7), Math.ceil(rows / 7));
  halo.ctx.drawImage(canvas, 0, 0, halo.canvas.width, halo.canvas.height);
  const soft = smallCanvas(cols, rows);
  soft.ctx.drawImage(halo.canvas, 0, 0, cols, rows);

  const a = ctx.getImageData(0, 0, cols, rows).data;
  const b = soft.ctx.getImageData(0, 0, cols, rows).data;
  const lum = new Float32Array(cols * rows);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = Math.max((a[i * 4 + 3] / 255) * 0.95, (b[i * 4 + 3] / 255) * 0.5, 0.05);
  }
  return { cols, rows, lum };
}

/** A ringed planet in shadow, dissolving into scattered marks. */
export function planet(x: number, y: number, i: number): number {
  const cx = 0.6;
  const cy = 0.4;
  const r = 0.26;
  const dx = (x - cx) / r;
  const dy = (y - cy) / r;
  const d2 = dx * dx + dy * dy;

  const u = dx * 0.34 + dy * 0.94;
  const v = dx * 0.94 - dy * 0.34;
  const e = Math.hypot(u / 2.05, v / 0.62);
  const inRing = e > 0.72 && e < 1 && !(e > 0.86 && e < 0.89);
  const front = v < 0;

  if (inRing && (front || d2 > 1)) return 0.62 + 0.3 * Math.sin(e * 60) + noise(i) * 0.1;
  if (d2 < 1) {
    const light = -dx * 0.62 - dy * 0.5 + Math.sqrt(1 - d2) * 0.6;
    return 0.98 - light * 0.95 + (noise(i) - 0.5) * 0.1;
  }
  // Thins out toward the bottom, where the film's details are printed
  const dust = Math.max(0, 1.1 - Math.sqrt(d2) * 0.4) * Math.min(1, Math.max(0, (0.92 - y) * 4));
  return noise(i) < dust * 0.5 ? dust * 0.3 : 0;
}
