'use client';

import { useEffect, useState } from 'react';
import { PosterArt } from '@/components/Art';
import Dialog from '@/components/Dialog';
import Stars from '@/components/Stars';
import { loadPoster, toText } from '@/lib/glyphs';
import { useArtPrefs } from '@/lib/prefs';
import { formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface Details {
  overview: string;
  release_date: string | null;
  vote_average: number;
  runtime: number | null;
  genres: string[];
  tagline: string | null;
}

interface DetailsDialogProps {
  movie: WatchedMovie;
  onClose: () => void;
  onStep: (by: 1 | -1) => void;
  onRate?: (movie: WatchedMovie, rating: number) => void;
  notify: (message: string) => void;
}

const cache = new Map<string, Details>();

const formatRuntime = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`);

export default function DetailsDialog({ movie, onClose, onStep, onRate, notify }: DetailsDialogProps) {
  const prefs = useArtPrefs();
  const [, setLoaded] = useState('');
  const [failedId, setFailedId] = useState('');
  const details = cache.get(movie.id);

  useEffect(() => {
    if (cache.has(movie.id)) return;
    const abort = new AbortController();
    fetch(`/api/tmdb/${movie.tmdb_id}?type=${movie.media_type}`, { signal: abort.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Request failed'))))
      .then((data: Details) => {
        cache.set(movie.id, data);
        setLoaded(movie.id);
      })
      .catch(() => {
        if (!abort.signal.aborted) setFailedId(movie.id);
      });
    return () => abort.abort();
  }, [movie.id, movie.tmdb_id, movie.media_type]);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(toText(await loadPoster(movie.poster_path, 80, 1.5, 'ascii')));
      notify('ASCII art copied');
    } catch {
      notify('Could not copy the art');
    }
  };

  const savePoster = async () => {
    try {
      const { downloadPoster } = await import('@/lib/poster');
      await downloadPoster(movie, prefs);
      notify('Poster saved');
    } catch {
      notify('Could not make the poster');
    }
  };

  const facts = [
    details?.release_date?.slice(0, 4),
    details?.runtime ? formatRuntime(details.runtime) : null,
    details?.vote_average ? `TMDB ${details.vote_average.toFixed(1)}` : null,
  ].filter(Boolean);

  return (
    <Dialog
      label={movie.title}
      onClose={onClose}
      className="details"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onStep(1);
        if (e.key === 'ArrowLeft') onStep(-1);
      }}
    >
      <div className="details-art">
        <PosterArt path={movie.poster_path} title={movie.title} cols={84} tuneIn />
      </div>
      <div className="details-text">
        <h2>{movie.title}</h2>
        {facts.length > 0 && <p className="details-facts">{facts.join(', ')}</p>}

        <p className="details-overview">
          {details?.overview ?? (failedId === movie.id ? 'The synopsis could not be loaded.' : 'Loading the synopsis')}
        </p>

        <dl>
          <div>
            <dt>Watched</dt>
            <dd>{formatWatchedDate(movie.watched_date)}</dd>
          </div>
          <div>
            <dt>Genre</dt>
            <dd>{details?.genres.join(', ') || movie.genre}</dd>
          </div>
          <div>
            <dt>Rating</dt>
            <dd>
              {movie.user_rating === null && !onRate ? (
                'Not rated'
              ) : (
                <Stars rating={movie.user_rating} onRate={onRate && ((r) => onRate(movie, r))} />
              )}
            </dd>
          </div>
          {movie.custom_category && (
            <div>
              <dt>Category</dt>
              <dd>{movie.custom_category}</dd>
            </div>
          )}
        </dl>

        <div className="details-actions">
          <button type="button" className="btn btn-solid" onClick={savePoster}>
            Save as poster
          </button>
          {movie.poster_path && (
            <button type="button" className="btn" onClick={copyText}>
              Copy ASCII
            </button>
          )}
          <button type="button" className="btn" onClick={() => onStep(-1)}>
            Previous
          </button>
          <button type="button" className="btn" onClick={() => onStep(1)}>
            Next
          </button>
        </div>
      </div>
    </Dialog>
  );
}
