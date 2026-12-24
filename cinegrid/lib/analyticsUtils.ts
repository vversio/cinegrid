import type { WatchedMovie } from './types';

export type TimeRange = 'all' | 'year';

export interface MonthCount {
  key: string; // "2025-01"
  label: string; // "Jan 2025"
  count: number;
}

export interface GenreCount {
  genre: string;
  count: number;
}

// Rough averages used for the hours estimate
const MOVIE_HOURS = 2;
const SERIES_HOURS = 6; // 8 episodes of 45 minutes

/**
 * Titles watched per month, oldest first. Months with nothing logged are kept
 * as zeros so the time axis stays even.
 */
export function getMonthlyActivity(movies: WatchedMovie[], range: TimeRange, now = new Date()): MonthCount[] {
  const counts = new Map<string, number>();
  movies.forEach((m) => {
    const key = m.watched_date.slice(0, 7);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  if (counts.size === 0) return [];

  const keys = Array.from(counts.keys()).sort();
  const toKey = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;
  const currentKey = toKey(now.getFullYear(), now.getMonth());
  const first = range === 'year' ? toKey(now.getFullYear(), 0) : keys[0];
  const last = keys[keys.length - 1] > currentKey ? keys[keys.length - 1] : currentKey;

  const months: MonthCount[] = [];
  let [year, month] = first.split('-').map(Number);
  month -= 1;
  for (let key = first; key <= last; key = toKey(year, month)) {
    months.push({
      key,
      label: new Date(year, month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      count: counts.get(key) || 0,
    });
    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }
  return months;
}

export function getGenreStats(movies: WatchedMovie[]): GenreCount[] {
  const counts = new Map<string, number>();
  movies.forEach((m) => counts.set(m.genre, (counts.get(m.genre) || 0) + 1));

  return Array.from(counts, ([genre, count]) => ({ genre, count })).sort(
    (a, b) => b.count - a.count || a.genre.localeCompare(b.genre)
  );
}

export function getQuickStats(movies: WatchedMovie[], now = new Date()) {
  const films = movies.filter((m) => m.media_type === 'movie').length;
  const series = movies.length - films;
  const rated = movies.filter((m) => m.user_rating !== null);
  const year = String(now.getFullYear());

  return {
    total: movies.length,
    films,
    series,
    hours: films * MOVIE_HOURS + series * SERIES_HOURS,
    avgRating: rated.length
      ? (rated.reduce((sum, m) => sum + (m.user_rating || 0), 0) / rated.length).toFixed(1)
      : null,
    thisYear: movies.filter((m) => m.watched_date.startsWith(year)).length,
  };
}
