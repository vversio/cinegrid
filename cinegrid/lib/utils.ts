export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** watched_date is a plain calendar date, so format it in UTC to avoid slipping a day. */
export function formatWatchedDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** A date in the visitor's own time zone, as YYYY-MM-DD. Today by default. */
export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function pickRandom<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}

/** The largest poster the site shows. The image route resizes it per use. */
export function posterSrc(path: string): string {
  return `https://image.tmdb.org/t/p/w500/${path.replace(/^\//, '')}`;
}
