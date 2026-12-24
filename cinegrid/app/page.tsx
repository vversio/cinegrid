'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { PatternArt } from '@/components/Art';
import Carousel from '@/components/Carousel';
import Header from '@/components/Header';
import Library from '@/components/Library';
import Stats from '@/components/Stats';
import { useAdmin } from '@/hooks/useAdmin';
import { useCollection } from '@/hooks/useCollection';
import { applyFilters, getUniqueGenres, useFilters } from '@/hooks/useFilters';
import { horizon } from '@/lib/glyphs';
import type { NewWatchedMovie, WatchedMovie } from '@/lib/types';
import { pickRandom } from '@/lib/utils';

const AddDialog = dynamic(() => import('@/components/AddDialog'));
const DetailsDialog = dynamic(() => import('@/components/DetailsDialog'));
const SignInDialog = dynamic(() => import('@/components/SignInDialog'));

function Home() {
  const { movies, favorites, status, add, remove, favorite, rate } = useCollection();
  const { isAdmin, signIn, signOut } = useAdmin();
  const { filterState, updateFilters, clearFilters, hasActiveFilters } = useFilters();

  const [openId, setOpenId] = useState<string | null>(null);
  const [panel, setPanel] = useState<'add' | 'sign-in' | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => applyFilters(movies, filterState), [movies, filterState]);
  const genres = useMemo(() => getUniqueGenres(movies), [movies]);
  const openMovie = movies.find((m) => m.id === openId);

  const open = useCallback((movie: WatchedMovie) => setOpenId(movie.id), []);

  const step = (by: 1 | -1) => {
    // Move through what is on screen, or the whole log if the title is filtered out
    const list = filtered.some((m) => m.id === openId) ? filtered : movies;
    const at = list.findIndex((m) => m.id === openId);
    setOpenId(list[(at + by + list.length) % list.length].id);
  };

  const pickOne = () => {
    const movie = pickRandom(filtered);
    if (movie) setOpenId(movie.id);
  };

  const handleRate = useCallback(
    (movie: WatchedMovie, rating: number) => {
      rate(movie, rating).then(
        () => setToast('Rating saved'),
        () => setToast('The rating could not be saved'),
      );
    },
    [rate],
  );

  const handleFavorite = useCallback(
    (movie: WatchedMovie) => {
      favorite(movie.id).then(
        (on) => setToast(on ? 'Added to favorites' : 'Removed from favorites'),
        () => setToast('The favorite could not be saved'),
      );
    },
    [favorite],
  );

  const handleDelete = useCallback(
    (movie: WatchedMovie) => {
      if (!confirm(`Delete ${movie.title} from the log?`)) return;
      remove(movie.id).then(
        () => setToast(`${movie.title} deleted`),
        () => setToast('The title could not be deleted'),
      );
    },
    [remove],
  );

  const handleAdd = async (movie: NewWatchedMovie) => {
    await add(movie);
    setToast(`${movie.title} added`);
  };

  return (
    <>
      <Header
        filterState={filterState}
        genres={genres}
        hasActiveFilters={hasActiveFilters}
        updateFilters={updateFilters}
        clearFilters={clearFilters}
        isAdmin={isAdmin}
        onAdd={() => setPanel('add')}
        onSignIn={() => setPanel('sign-in')}
        onSignOut={() => signOut().catch(() => setToast('Could not sign out'))}
      />

      <main>
        <Carousel
          favorites={favorites}
          isLoading={status === 'loading'}
          onOpen={open}
          onRate={isAdmin ? handleRate : undefined}
        />
        {movies.length > 0 && (
          <Stats
            movies={movies}
            activeGenre={filterState.genres[0]}
            onGenre={(genre) => updateFilters({ genres: genre ? [genre] : [] })}
            onOpen={open}
          />
        )}
        <Library
          movies={filtered}
          status={status}
          hasActiveFilters={hasActiveFilters}
          clearFilters={clearFilters}
          onOpen={open}
          onRandom={pickOne}
          onAdd={isAdmin ? () => setPanel('add') : undefined}
          onRate={isAdmin ? handleRate : undefined}
          onFavorite={isAdmin ? handleFavorite : undefined}
          onDelete={isAdmin ? handleDelete : undefined}
        />
      </main>

      <footer>
        <div className="horizon">
          <PatternArt cols={186} ratio={0.12} pattern={horizon} />
        </div>
        <div className="footer-text">
          <strong>CineGrid</strong>
          <p>A log kept by vversio.</p>
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </div>
      </footer>

      {openMovie && (
        <DetailsDialog
          movie={openMovie}
          onClose={() => setOpenId(null)}
          onStep={step}
          onRate={isAdmin ? handleRate : undefined}
          notify={setToast}
        />
      )}
      {panel === 'add' && isAdmin && <AddDialog onClose={() => setPanel(null)} onAdd={handleAdd} />}
      {panel === 'sign-in' && <SignInDialog onClose={() => setPanel(null)} signIn={signIn} />}

      <Toast message={toast} />
    </>
  );
}

/** A popover sits in the browser's top layer, so it shows above open dialogs too. */
function Toast({ message }: { message: string }) {
  return (
    <div
      key={message}
      role="status"
      className="toast"
      popover="manual"
      ref={(el) => {
        if (el?.isConnected && message) el.showPopover?.();
      }}
    >
      {message}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
