'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { PosterArt } from '@/components/Art';
import Stars from '@/components/Stars';
import type { FilterState, MediaFilter, SortOption } from '@/hooks/useFilters';
import { setArtPrefs, useArtPrefs } from '@/lib/prefs';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface LibraryProps {
  movies: WatchedMovie[];
  status: 'loading' | 'ready' | 'error';
  filterState: FilterState;
  genres: string[];
  hasActiveFilters: boolean;
  updateFilters: (updates: Partial<FilterState>) => void;
  clearFilters: () => void;
  onOpen: (movie: WatchedMovie) => void;
  onRandom: () => void;
  /** Passed only to the owner of the log */
  onAdd?: () => void;
  onRate?: (movie: WatchedMovie, rating: number) => void;
  onFavorite?: (movie: WatchedMovie) => void;
  onDelete?: (movie: WatchedMovie) => void;
}

type View = 'posters' | 'index';

export default function Library({
  movies,
  status,
  filterState,
  genres,
  hasActiveFilters,
  updateFilters,
  clearFilters,
  onOpen,
  onRandom,
  onAdd,
  onRate,
  onFavorite,
  onDelete,
}: LibraryProps) {
  const [view, setView] = useState<View>('posters');
  const { mode, ink } = useArtPrefs();

  return (
    <section className="library" id="log" aria-labelledby="log-title">
      <div className="library-head">
        <h2 id="log-title">
          The log <span>{status === 'ready' && movies.length}</span>
        </h2>
        <div className="library-options">
          <Segment
            label="View"
            value={view}
            options={[
              ['posters', 'Posters'],
              ['index', 'Index'],
            ]}
            onChange={setView}
          />
          <Segment
            label="Drawn in"
            value={mode}
            options={[
              ['ascii', 'ASCII'],
              ['dots', 'Dots'],
            ]}
            onChange={(next) => setArtPrefs({ mode: next })}
          />
          <Segment
            label="Color"
            value={ink}
            options={[
              ['thermal', 'Heat'],
              ['source', 'Original'],
            ]}
            onChange={(next) => setArtPrefs({ ink: next })}
          />
          <button type="button" className="btn btn-solid" onClick={onRandom} disabled={movies.length === 0}>
            Pick one for me
          </button>
          {onAdd && (
            <button type="button" className="btn" onClick={onAdd}>
              Log a title
            </button>
          )}
        </div>
      </div>

      <div className="filters">
        <SearchField value={filterState.search} onChange={(search) => updateFilters({ search })} />
        <Select
          label="Sort"
          value={filterState.sort}
          onChange={(sort) => updateFilters({ sort: sort as SortOption })}
          options={[
            ['recent', 'Newest first'],
            ['oldest', 'Oldest first'],
            ['rating-desc', 'Highest rated'],
            ['title-asc', 'Title A to Z'],
            ['title-desc', 'Title Z to A'],
          ]}
        />
        <Select
          label="Type"
          value={filterState.mediaType}
          onChange={(type) => updateFilters({ mediaType: type as MediaFilter })}
          options={[
            ['all', 'All'],
            ['movie', 'Movies'],
            ['series', 'Series'],
          ]}
        />
        <Select
          label="Genre"
          value={filterState.genres[0] ?? ''}
          onChange={(genre) => updateFilters({ genres: genre ? [genre] : [] })}
          options={[['', 'All'], ...genres.map((g): [string, string] => [g, g])]}
        />
        <Select
          label="Rating"
          value={filterState.minRating?.toString() ?? ''}
          onChange={(rating) => updateFilters({ minRating: rating ? Number(rating) : null })}
          options={[
            ['', 'Any'],
            ['5', '5 stars'],
            ['4', '4 and up'],
            ['3', '3 and up'],
            ['2', '2 and up'],
            ['1', '1 and up'],
          ]}
        />
        <button type="button" className="btn" onClick={clearFilters} disabled={!hasActiveFilters}>
          Clear
        </button>
      </div>

      {status === 'error' ? (
        <p className="empty">The collection could not be loaded. Refresh the page to try again.</p>
      ) : status === 'loading' ? (
        <p className="empty">Loading the log</p>
      ) : movies.length === 0 ? (
        <div className="empty">
          <p>{hasActiveFilters ? 'Nothing matches these filters.' : 'Nothing logged yet.'}</p>
          {hasActiveFilters ? (
            <button type="button" className="btn" onClick={clearFilters}>
              Clear filters
            </button>
          ) : (
            onAdd && (
              <button type="button" className="btn btn-solid" onClick={onAdd}>
                Log your first title
              </button>
            )
          )}
        </div>
      ) : view === 'posters' ? (
        <ul className="posters">
          {movies.map((movie) => (
            <Poster
              key={movie.id}
              movie={movie}
              onOpen={onOpen}
              onRate={onRate}
              onFavorite={onFavorite}
              onDelete={onDelete}
            />
          ))}
        </ul>
      ) : (
        <ol className="index">
          {movies.map((movie) => (
            <li key={movie.id}>
              <button type="button" onClick={() => onOpen(movie)}>
                <span>{formatWatchedDate(movie.watched_date)}</span>
                <strong>{movie.title}</strong>
                <span>{movie.genre}</span>
                <span>{movie.media_type === 'series' ? 'Series' : 'Movie'}</span>
                <Stars rating={movie.user_rating} />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

type PosterProps = { movie: WatchedMovie } & Pick<LibraryProps, 'onOpen' | 'onRate' | 'onFavorite' | 'onDelete'>;

const Poster = memo(function Poster({ movie, onOpen, onRate, onFavorite, onDelete }: PosterProps) {
  return (
    <li className="poster">
      <button type="button" className="poster-art" aria-label={`Open ${movie.title}`} onClick={() => onOpen(movie)}>
        <PosterArt path={movie.poster_path} title={movie.title} />
      </button>
      <h3 title={movie.title}>{movie.title}</h3>
      <p>
        <time dateTime={movie.watched_date}>{formatWatchedDate(movie.watched_date)}</time>
        {(movie.user_rating !== null || onRate) && (
          <Stars rating={movie.user_rating} onRate={onRate && ((r) => onRate(movie, r))} />
        )}
      </p>
      <p>
        <span>{movie.media_type === 'series' ? `${movie.genre}, series` : movie.genre}</span>
        {movie.is_favorite && !onFavorite && <span>Favorite</span>}
      </p>
      {onFavorite && onDelete && (
        <p>
          <button type="button" className="link" aria-pressed={movie.is_favorite} onClick={() => onFavorite(movie)}>
            {movie.is_favorite ? 'Unfavorite' : 'Favorite'}
          </button>
          <button type="button" className="link" onClick={() => onDelete(movie)}>
            Delete
          </button>
        </p>
      )}
    </li>
  );
});

function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segment" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className={cn('select', value !== options[0][0] && 'is-set')}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);

  // "/" jumps to search from anywhere that is not already a text field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey) return;
      if ((e.target as HTMLElement).closest('input, select, textarea, dialog')) return;
      e.preventDefault();
      ref.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <input
      ref={ref}
      type="search"
      className="field"
      aria-label="Search titles"
      placeholder="Search titles (press /)"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
