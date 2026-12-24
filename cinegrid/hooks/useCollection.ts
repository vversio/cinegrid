'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { addWatchedMovie, deleteWatchedMovie, getWatchedMovies, toggleFavorite, updateRating } from '@/lib/database';
import type { NewWatchedMovie, WatchedMovie } from '@/lib/types';

/** The whole log in one request, with favorites derived from it. */
export function useCollection() {
  const [movies, setMovies] = useState<WatchedMovie[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let ignore = false;
    getWatchedMovies().then(
      (rows) => {
        if (ignore) return;
        setMovies(rows);
        setStatus('ready');
      },
      (error) => {
        console.error(error);
        if (!ignore) setStatus('error');
      }
    );
    return () => {
      ignore = true;
    };
  }, []);

  const favorites = useMemo(
    () => movies.filter((m) => m.is_favorite).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [movies]
  );

  const patch = useCallback((id: string, change: Partial<WatchedMovie>) => {
    setMovies((all) => all.map((m) => (m.id === id ? { ...m, ...change } : m)));
  }, []);

  const add = useCallback(async (movie: NewWatchedMovie) => {
    const saved = await addWatchedMovie(movie);
    setMovies((all) => [saved, ...all]);
    return saved;
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteWatchedMovie(id);
    setMovies((all) => all.filter((m) => m.id !== id));
  }, []);

  const favorite = useCallback(
    async (id: string) => {
      const value = await toggleFavorite(id);
      patch(id, { is_favorite: value });
      return value;
    },
    [patch]
  );

  /** Shows the new rating at once and puts the old one back if saving fails. */
  const rate = useCallback(
    async (movie: WatchedMovie, rating: number) => {
      patch(movie.id, { user_rating: rating });
      try {
        await updateRating(movie.id, rating);
      } catch (error) {
        patch(movie.id, { user_rating: movie.user_rating });
        throw error;
      }
    },
    [patch]
  );

  return { movies, favorites, status, add, remove, favorite, rate };
}
