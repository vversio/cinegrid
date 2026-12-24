'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getGenres, getMonthTicks, getStats, getWatchedDays, getYears, WEEKS } from '@/lib/stats';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface StatsProps {
  movies: WatchedMovie[];
  activeGenre?: string;
  onGenre: (genre: string | null) => void;
  onOpen: (movie: WatchedMovie) => void;
}

const TOP_GENRES = 5;

/** One band of figures. In the year map every dot is a day, and the lit ones had a screening. */
export default function Stats({ movies, activeGenre, onGenre, onOpen }: StatsProps) {
  const stats = useMemo(() => getStats(movies), [movies]);
  const genres = useMemo(() => getGenres(movies).slice(0, TOP_GENRES), [movies]);
  const years = useMemo(() => getYears(movies), [movies]);

  const [pickedYear, setPickedYear] = useState<number | null>(null);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const year = pickedYear !== null && years.includes(pickedYear) ? pickedYear : years[years.length - 1];

  const days = useMemo(() => getWatchedDays(movies, year), [movies, year]);
  const months = useMemo(() => getMonthTicks(movies, year), [movies, year]);
  const selected = days.find((d) => d.date === pickedDate) ?? days[days.length - 1];
  const yearTotal = days.reduce((sum, d) => sum + d.movies.length, 0);

  // Narrow screens scroll the map, so start at the day that is lit
  const scroller = useRef<HTMLDivElement>(null);
  const selectedCol = selected?.col ?? 0;
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (selectedCol / WEEKS) * el.scrollWidth - el.clientWidth * 0.7;
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pointing at a genre picks its days out of the map
  const [hoverGenre, setHoverGenre] = useState<string | null>(null);
  const litGenre = hoverGenre ?? activeGenre;

  const yearIndex = years.indexOf(year);
  const stepYear = (by: number) => {
    setPickedYear(years[yearIndex + by]);
    setPickedDate(null);
  };

  return (
    <section className="stats" aria-label="Watching stats">
      <div className="totals">
        <p>
          <strong>{movies.length}</strong>
          <span>
            titles logged
            <br />
            about {stats.hours.toLocaleString('en-US')} hours
          </span>
        </p>
        <dl>
          <div>
            <dt>Movies</dt>
            <dd>{stats.films}</dd>
          </div>
          <div>
            <dt>Series</dt>
            <dd>{stats.series}</dd>
          </div>
          <div>
            <dt>Average rating</dt>
            <dd>{stats.avgRating ?? 'None'}</dd>
          </div>
        </dl>
      </div>

      <div className="year">
        <div className="daymap-head">
          <h2>{year}</h2>
          <p>
            {yearTotal} {yearTotal === 1 ? 'title' : 'titles'}
          </p>
          {years.length > 1 && (
            <div className="flex gap-2">
              <button type="button" className="btn" disabled={yearIndex === 0} onClick={() => stepYear(-1)}>
                Earlier
              </button>
              <button
                type="button"
                className="btn"
                disabled={yearIndex === years.length - 1}
                onClick={() => stepYear(1)}
              >
                Later
              </button>
            </div>
          )}
        </div>

        <div ref={scroller} className="daymap-scroll">
          <div className="daymap-track">
            <div className="daymap" style={{ '--weeks': WEEKS } as React.CSSProperties}>
              {selected && (
                <span
                  key={selected.date}
                  className="flare"
                  aria-hidden
                  style={{
                    left: `${((selected.col + 0.5) / WEEKS) * 100}%`,
                    top: `${((selected.row + 0.5) / 7) * 100}%`,
                  }}
                />
              )}
              <div className="daymap-dots">
                {days.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    aria-label={`${formatWatchedDate(day.date)}: ${day.movies.map((m) => m.title).join(', ')}`}
                    title={day.movies.map((m) => m.title).join(', ')}
                    aria-pressed={day === selected}
                    className={cn(
                      'day',
                      day.movies.length > 1 && 'is-double',
                      litGenre && !day.movies.some((m) => m.genre === litGenre) && 'is-dim',
                    )}
                    style={{ gridColumn: day.col + 1, gridRow: day.row + 1 }}
                    onClick={() => setPickedDate(day.date)}
                  />
                ))}
              </div>
              <div className="daymap-months">
                {months.map((m) => (
                  <span key={m.label} style={{ left: `${(m.col / WEEKS) * 100}%` }}>
                    {m.label} <b>{m.count || ''}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {selected && (
          <p className="daymap-caption" aria-live="polite">
            <span>{formatWatchedDate(selected.date)}</span>
            {selected.movies.map((m) => (
              <button key={m.id} type="button" className="link" onClick={() => onOpen(m)}>
                {m.title}
              </button>
            ))}
          </p>
        )}
      </div>

      <div className="genres">
        <h2>Top genres</h2>
        <ul>
          {genres.map(([genre, count]) => {
            const isActive = genre === activeGenre;
            return (
              <li key={genre}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  title={isActive ? 'Show every genre' : `Show only ${genre}`}
                  onPointerEnter={() => setHoverGenre(genre)}
                  onPointerLeave={() => setHoverGenre(null)}
                  onClick={() => onGenre(isActive ? null : genre)}
                >
                  <span className="truncate">{genre}</span>
                  <span>
                    <span className="genre-bar" style={{ width: `${(count / genres[0][1]) * 100}%` }} />
                  </span>
                  <span>{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
