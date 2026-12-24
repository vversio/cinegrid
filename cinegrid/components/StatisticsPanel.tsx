'use client';

import { memo, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { getGenreStats, getMonthlyActivity, getQuickStats, type TimeRange } from '@/lib/analyticsUtils';
import type { WatchedMovie } from '@/lib/types';

interface StatisticsPanelProps {
  movies: WatchedMovie[];
  isLoading?: boolean;
  activeGenre?: string;
  onGenreSelect: (genre: string | null) => void;
}

const TIME_RANGE_KEY = 'cinegrid-analytics-time-range';
const TOP_GENRES = 5;

/** The readout strip: totals, activity over time and genres, on one shared baseline. */
const StatisticsPanel = memo(function StatisticsPanel({
  movies,
  isLoading = false,
  activeGenre,
  onGenreSelect,
}: StatisticsPanelProps) {
  const stats = useMemo(() => getQuickStats(movies), [movies]);
  const genres = useMemo(() => getGenreStats(movies).slice(0, TOP_GENRES), [movies]);

  if (isLoading) {
    return (
      <div className="grid gap-[var(--pad)] p-[var(--pad)] lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="shimmer h-44 rounded-xl" />
        ))}
      </div>
    );
  }
  if (movies.length === 0) return null;

  const figures = [
    { label: 'Movies', value: stats.films },
    { label: 'Series', value: stats.series },
    { label: 'This year', value: stats.thisYear },
    { label: 'Avg. rating', value: stats.avgRating ?? 'None' },
  ];

  return (
    <section
      aria-label="Watching stats"
      className="grid divide-y divide-border-subtle md:grid-cols-2 md:divide-y-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)] lg:divide-x"
    >
      <div className="flex min-w-0 flex-col justify-between gap-5 p-[var(--pad)]">
        <div className="flex items-end gap-4">
          <span className="chrome-text text-[64px] leading-[0.9]">{stats.total}</span>
          <span className="text-sm leading-5 text-text-secondary">
            titles logged
            <br />
            about {stats.hours.toLocaleString('en-US')} hours
          </span>
        </div>
        <dl className="grid grid-cols-4 gap-3">
          {figures.map((f) => (
            <div key={f.label} className="flex min-w-0 flex-col-reverse">
              <dt className="text-[13px] leading-5 text-text-secondary">{f.label}</dt>
              <dd className="text-xl font-semibold leading-7">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ActivityChart movies={movies} />

      <div className="min-w-0 p-[var(--pad)] md:col-span-2 md:border-t lg:col-span-1 lg:border-t-0">
        <h3 className="text-sm font-medium leading-8">Top genres</h3>
        <ul className="mt-2">
          {genres.map(({ genre, count }) => {
            const isActive = activeGenre === genre;
            return (
              <li key={genre}>
                <button
                  type="button"
                  onClick={() => onGenreSelect(isActive ? null : genre)}
                  aria-pressed={isActive}
                  title={isActive ? 'Show all genres' : `Show only ${genre}`}
                  className={cn(
                    'group/genre grid h-7 w-full grid-cols-[112px_minmax(0,1fr)_24px] items-center gap-3 rounded-md text-left text-sm hover:text-text-primary',
                    isActive ? 'text-text-primary' : 'text-text-secondary'
                  )}
                >
                  <span className="truncate">{genre}</span>
                  <span className="h-2">
                    <span
                      className={cn(
                        'block h-full rounded-r bg-gradient-to-r from-[#66727f] to-[#dfe7ef] transition-opacity group-hover/genre:opacity-100',
                        activeGenre && !isActive ? 'opacity-35' : 'opacity-90'
                      )}
                      style={{ width: `${(count / genres[0].count) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-text-primary">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
});

function ActivityChart({ movies }: { movies: WatchedMovie[] }) {
  // Rendered client-side only, after movies load, so storage is safe to read here
  const [range, setRange] = useState<TimeRange>(() =>
    typeof window !== 'undefined' && localStorage.getItem(TIME_RANGE_KEY) === 'year' ? 'year' : 'all'
  );
  const [active, setActive] = useState<number | null>(null);

  const months = useMemo(() => getMonthlyActivity(movies, range), [movies, range]);
  const max = Math.max(1, ...months.map((m) => m.count));
  const peak = months.findIndex((m) => m.count === max);
  const shown = active !== null ? months[active] : undefined;

  const changeRange = (next: TimeRange) => {
    setRange(next);
    setActive(null);
    localStorage.setItem(TIME_RANGE_KEY, next);
  };

  return (
    <div className="flex min-w-0 flex-col p-[var(--pad)]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="truncate text-sm font-medium leading-8" aria-live="polite">
          {shown ? (
            <>
              {shown.label} <span className="text-text-secondary">{shown.count} watched</span>
            </>
          ) : (
            'Watched per month'
          )}
        </h3>
        <div className="flex shrink-0 gap-1">
          {(['all', 'year'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => changeRange(r)}
              aria-pressed={range === r}
              className={cn('btn !h-8 !px-3 !text-[13px]', range === r && 'btn-chrome')}
            >
              {r === 'all' ? 'All time' : 'This year'}
            </button>
          ))}
        </div>
      </div>

      <div
        className="mt-3 flex min-h-[112px] flex-1 items-stretch justify-between border-b border-border-default"
        onMouseLeave={() => setActive(null)}
      >
        {months.map((m, i) => (
          <div
            key={m.key}
            role="img"
            aria-label={`${m.label}: ${m.count} watched`}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            className="flex min-w-0 flex-1 flex-col items-center justify-end px-px"
          >
            {i === peak && active === null && (
              <span className="mb-1 text-[13px] leading-4 text-text-secondary">{m.count}</span>
            )}
            <span
              className={cn(
                'chrome-fill block w-full max-w-6 rounded-t transition-opacity',
                active !== null && active !== i && 'opacity-40'
              )}
              style={{ height: `${(m.count / max) * 80}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[13px] leading-4 text-text-secondary">
        <span>{months[0]?.label}</span>
        {months.length > 1 && <span>{months[months.length - 1].label}</span>}
      </div>
    </div>
  );
}

export default StatisticsPanel;
