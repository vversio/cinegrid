import type { WatchedMovie } from './types';

// Rough averages used for the hours estimate
const MOVIE_HOURS = 2;
const SERIES_HOURS = 6; // 8 episodes of 45 minutes
const DAY = 864e5;

export function getStats(movies: WatchedMovie[]) {
  const films = movies.filter((m) => m.media_type === 'movie').length;
  const series = movies.length - films;
  const rated = movies.filter((m) => m.user_rating !== null);
  return {
    films,
    series,
    hours: films * MOVIE_HOURS + series * SERIES_HOURS,
    avgRating: rated.length
      ? (rated.reduce((sum, m) => sum + (m.user_rating || 0), 0) / rated.length).toFixed(1)
      : null,
  };
}

export function getGenres(movies: WatchedMovie[]): [genre: string, count: number][] {
  const counts = new Map<string, number>();
  movies.forEach((m) => counts.set(m.genre, (counts.get(m.genre) || 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function getYears(movies: WatchedMovie[]): number[] {
  return [...new Set(movies.map((m) => Number(m.watched_date.slice(0, 4))))].sort((a, b) => a - b);
}

export interface WatchedDay {
  date: string;
  col: number; // week of the year, from 0
  row: number; // Sunday is 0
  movies: WatchedMovie[];
}

/** A year holds at most 54 calendar weeks (a leap year starting on a Saturday). */
export const WEEKS = 54;

const weekColumn = (time: number, yearStart: number) =>
  Math.floor(((time - yearStart) / DAY + new Date(yearStart).getUTCDay()) / 7);

export function getWatchedDays(movies: WatchedMovie[], year: number): WatchedDay[] {
  const start = Date.UTC(year, 0, 1);
  const days = new Map<string, WatchedDay>();
  movies.forEach((movie) => {
    const date = movie.watched_date.slice(0, 10);
    if (!date.startsWith(String(year))) return;
    const existing = days.get(date);
    if (existing) {
      existing.movies.push(movie);
      return;
    }
    const time = Date.parse(date);
    days.set(date, { date, col: weekColumn(time, start), row: new Date(time).getUTCDay(), movies: [movie] });
  });
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function getMonthTicks(movies: WatchedMovie[], year: number) {
  const start = Date.UTC(year, 0, 1);
  return Array.from({ length: 12 }, (_, m) => {
    const time = Date.UTC(year, m, 1);
    const key = new Date(time).toISOString().slice(0, 7);
    return {
      label: new Date(time).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      col: weekColumn(time, start),
      count: movies.filter((movie) => movie.watched_date.startsWith(key)).length,
    };
  });
}
