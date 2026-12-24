import { noise } from './glyphs';
import type { WatchedMovie } from './types';
import { formatWatchedDate, posterSrc } from './utils';

const W = 1080;
const H = 1920;
const ART_H = 1340;
const M = 56;

/** Draws a 1080 by 1920 screening poster for one title and downloads it. */
export async function downloadPoster(movie: WatchedMovie) {
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b090c';
  ctx.fillRect(0, 0, W, H);
  if (movie.poster_path) {
    // Through the site's own image route, so the canvas may be exported
    const img = new Image();
    img.src = `/_next/image?url=${encodeURIComponent(posterSrc(movie.poster_path))}&w=640&q=75`;
    await img.decode();
    // Cover crop, biased to the top where faces usually are
    const scale = Math.max(W / img.naturalWidth, ART_H / img.naturalHeight);
    const [w, h] = [img.naturalWidth * scale, img.naturalHeight * scale];
    ctx.drawImage(img, (W - w) / 2, (ART_H - h) * 0.25, w, h);
  }
  ctx.fillStyle = '#e6d3c3';
  ctx.fillRect(0, ART_H, W, H - ART_H);

  // The art crumbles into the caption
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < W / 12; col++) {
      const size = 6.6 * (1 - row / 14) - noise(row * 97 + col) * 2;
      if (size <= 0.4) continue;
      ctx.beginPath();
      ctx.arc(col * 12 + 6, ART_H + row * 12, size, 0, 7);
      ctx.fillStyle = '#0b090c';
      ctx.fill();
    }
  }

  ctx.fillStyle = '#0b090c';
  ctx.textBaseline = 'alphabetic';
  let size = 104;
  let lines: string[] = [];
  do {
    size -= 6;
    ctx.font = `900 ${size}px ${family}`;
    lines = wrap(ctx, movie.title, W - M * 2);
  } while ((lines.length > 2 || lines.some((l) => ctx.measureText(l).width > W - M * 2)) && size > 40);
  lines.forEach((line, i) => ctx.fillText(line, M, ART_H + 230 + size * 0.4 + i * size));

  ctx.font = `600 30px ${family}`;
  const base = H - M;
  ctx.fillText(movie.genre, M, base - 40);
  ctx.fillText(`Watched ${formatWatchedDate(movie.watched_date)}`, M, base);
  ctx.textAlign = 'right';
  if (movie.user_rating) ctx.fillText(`${movie.user_rating} out of 5`, W - M, base - 40);
  ctx.fillText('CineGrid', W - M, base);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not encode the poster');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${movie.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}-poster.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}
