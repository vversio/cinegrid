'use client';

import { useEffect, useState } from 'react';
import { PosterArt } from '@/components/Art';
import Dialog from '@/components/Dialog';
import Stars from '@/components/Stars';
import { todayISO } from '@/lib/utils';
import { TMDB_GENRES } from '@/lib/types';
import type { MediaType, NewWatchedMovie, TMDBMovie, TMDBSeries } from '@/lib/types';

interface AddDialogProps {
  onClose: () => void;
  onAdd: (movie: NewWatchedMovie) => Promise<unknown>;
}

type Result = TMDBMovie | TMDBSeries;

const GENRES = Object.values(TMDB_GENRES).sort();
const titleOf = (item: Result) => ('title' in item ? item.title : item.name);
const yearOf = (item: Result) =>
  ('release_date' in item ? item.release_date : item.first_air_date)?.slice(0, 4) || 'Year unknown';

export default function AddDialog({ onClose, onAdd }: AddDialogProps) {
  const [type, setType] = useState<MediaType>('movie');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ key: string; items: Result[]; failed?: boolean }>({ key: '', items: [] });
  const [picked, setPicked] = useState<Result | null>(null);
  const [date, setDate] = useState(() => todayISO());
  const [genre, setGenre] = useState('');
  const [rating, setRating] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const term = query.trim();
  const key = term.length >= 2 ? `${type}:${term}` : '';

  useEffect(() => {
    if (!key) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/tmdb?query=${encodeURIComponent(term)}&type=${type}`, { signal: abort.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Search failed'))))
        .then((data) => setFound({ key, items: (data.results ?? []).slice(0, 6) }))
        .catch(() => {
          if (!abort.signal.aborted) setFound({ key, items: [], failed: true });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [key, term, type]);

  const pick = (item: Result) => {
    setPicked(item);
    setGenre(TMDB_GENRES[item.genre_ids?.[0]] ?? '');
    setQuery('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!picked) return;
    const form = new FormData(e.currentTarget);
    setIsBusy(true);
    setError('');
    try {
      await onAdd({
        tmdb_id: picked.id,
        title: titleOf(picked),
        poster_path: picked.poster_path || '',
        watched_date: date,
        genre,
        custom_category: String(form.get('category') || '').trim() || null,
        media_type: type,
        is_favorite: form.get('favorite') === 'on',
        user_rating: rating,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this title');
      setIsBusy(false);
    }
  };

  const isCurrent = found.key === key;

  return (
    <Dialog label="Log a title" onClose={onClose}>
      <form onSubmit={handleSubmit} className="form">
        <h2>Log a title</h2>

        <div className="segment" role="group" aria-label="Type">
          {(['movie', 'series'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => {
                setType(t);
                setPicked(null);
              }}
            >
              {t === 'movie' ? 'Movie' : 'Series'}
            </button>
          ))}
        </div>

        {picked ? (
          <div className="picked">
            <div>
              <PosterArt path={picked.poster_path} title={titleOf(picked)} cols={40} />
            </div>
            <p>
              <strong>{titleOf(picked)}</strong>
              {yearOf(picked)}
              <button type="button" className="link" onClick={() => setPicked(null)}>
                Choose another
              </button>
            </p>
          </div>
        ) : (
          <div>
            <label>
              Search TMDB
              <input
                className="field"
                type="search"
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              />
            </label>
            {key && (
              <ul className="results">
                {!isCurrent && <li>Searching</li>}
                {isCurrent && found.items.length === 0 && (
                  <li>{found.failed ? 'Search is not available right now.' : 'No results.'}</li>
                )}
                {isCurrent &&
                  found.items.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => pick(item)}>
                        <strong>{titleOf(item)}</strong> {yearOf(item)}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}

        <div className="form-row">
          <label>
            Date watched
            <input
              className="field"
              type="date"
              value={date}
              required
              onChange={(e) => setDate(e.target.value)}
              onPaste={(e) => {
                const parsed = new Date(e.clipboardData.getData('text').trim());
                if (isNaN(parsed.getTime())) return;
                e.preventDefault();
                const text = e.clipboardData.getData('text').trim();
                setDate(/^\d{4}-\d{2}-\d{2}$/.test(text) ? text : todayISO(parsed));
              }}
            />
          </label>
          <label>
            Genre
            <select className="field" value={genre} required onChange={(e) => setGenre(e.target.value)}>
              <option value="">Choose</option>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Category (optional)
          <input className="field" name="category" placeholder="Late night horror" />
        </label>

        <div className="form-row items-center">
          <div className="flex items-center gap-3">
            Rating <Stars rating={rating} onRate={(r) => setRating(r === rating ? null : r)} />
          </div>
          <label className="check">
            <input type="checkbox" name="favorite" /> Add to favorites
          </label>
        </div>

        {error && <p role="alert">{error}</p>}
        <button type="submit" className="btn btn-solid" disabled={!picked || isBusy}>
          {isBusy ? 'Saving' : 'Add to the log'}
        </button>
      </form>
    </Dialog>
  );
}
