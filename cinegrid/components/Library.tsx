'use client';

import { memo, useState } from 'react';
import Poster from '@/components/Poster';
import Stars from '@/components/Stars';
import { formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface LibraryProps {
  movies: WatchedMovie[];
  status: 'loading' | 'ready' | 'error';
  hasActiveFilters: boolean;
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
  hasActiveFilters,
  clearFilters,
  onOpen,
  onRandom,
  onAdd,
  onRate,
  onFavorite,
  onDelete,
}: LibraryProps) {
  const [view, setView] = useState<View>('posters');

  return (
    <section className="library" id="log" aria-labelledby="log-title">
      <div className="library-head">
        <h2 id="log-title">
          {hasActiveFilters ? 'Filtered' : 'Recently watched'} <span>{status === 'ready' && movies.length}</span>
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
          <button type="button" className="btn" onClick={onRandom} disabled={movies.length === 0}>
            Pick one for me
          </button>
        </div>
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
            <Card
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

type CardProps = { movie: WatchedMovie } & Pick<LibraryProps, 'onOpen' | 'onRate' | 'onFavorite' | 'onDelete'>;

const Card = memo(function Card({ movie, onOpen, onRate, onFavorite, onDelete }: CardProps) {
  return (
    <li className="poster">
      <button type="button" className="poster-art" aria-label={`Open ${movie.title}`} onClick={() => onOpen(movie)}>
        <Poster path={movie.poster_path} title={movie.title} sizes="(max-width: 767px) 46vw, 190px" />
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
