'use client';

import { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Toaster, toast } from 'sonner';
import { supabase } from '@/lib/supabaseClient';
import type { WatchedMovie } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

import BackgroundEffect from '@/components/ui/BackgroundEffect';
import Header from '@/components/ui/Header';
import FilterControls from '@/components/ui/FilterControls';
import FavoritesCarousel from '@/components/FavoritesCarousel';
import MovieCard from '@/components/MovieCard';
import StatisticsPanel from '@/components/StatisticsPanel';
import { useFilters, applyFilters, getUniqueGenres } from '@/hooks/useFilters';
import { useMovies, useFavorites } from '@/hooks/useMovies';
import { useAddMovie, useDeleteMovie, useToggleFavorite, useUpdateRating } from '@/hooks/useMovieMutations';

// Lazy load modals for better initial page load
const AddMovieModal = dynamic(() => import('@/components/AddMovieModal'), {
  loading: () => null,
});
const MovieDetailsModal = dynamic(() => import('@/components/MovieDetailsModal'), {
  loading: () => null,
});

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || '';

function HomeContent() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<WatchedMovie | null>(null);

  const { filterState, updateFilters, clearFilters, hasActiveFilters } = useFilters();

  // React Query hooks
  const { data: movies = [], isLoading: moviesLoading, error: moviesError } = useMovies();
  const { data: favorites = [], isLoading: favoritesLoading } = useFavorites();
  const addMovieMutation = useAddMovie();
  const deleteMovieMutation = useDeleteMovie();
  const toggleFavoriteMutation = useToggleFavorite();
  const updateRatingMutation = useUpdateRating();

  const isLoading = moviesLoading || favoritesLoading;

  // User management
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      setIsAdminUser(user?.email === ADMIN_EMAIL);
    };
    fetchUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;
      setUser(user);
      setIsAdminUser(user?.email === ADMIN_EMAIL);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuthChange = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    setIsAdminUser(user?.email === ADMIN_EMAIL);
  };

  // Mutation handlers - memoized to prevent child re-renders
  const handleMovieAdded = useCallback(() => {
    setIsModalOpen(false);
    toast.success('Added to your collection');
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteMovieMutation.mutateAsync(id);
      toast.success('Removed from collection');
    } catch {
      toast.error('Failed to delete');
    }
  }, [deleteMovieMutation]);

  const handleToggleFavorite = useCallback(async (id: string) => {
    try {
      const result = await toggleFavoriteMutation.mutateAsync(id);
      toast.success(result ? 'Added to favorites' : 'Removed from favorites');
    } catch {
      toast.error('Failed to update favorite');
    }
  }, [toggleFavoriteMutation]);

  const handleRatingChange = useCallback(async (id: string, rating: number) => {
    try {
      await updateRatingMutation.mutateAsync({ id, rating });
      toast.success('Rating updated');
    } catch {
      toast.error('Failed to update rating');
    }
  }, [updateRatingMutation]);

  // Apply filters and sorting - also to favorites
  const filteredMovies = useMemo(() => {
    return applyFilters(movies, filterState);
  }, [movies, filterState]);

  const filteredFavorites = useMemo(() => {
    return applyFilters(favorites, filterState);
  }, [favorites, filterState]);

  const availableGenres = useMemo(() => {
    return getUniqueGenres(movies);
  }, [movies]);

  // Filter controls - memoized to prevent re-creation on every render
  const navbarFilterControls = useMemo(() => (
    <FilterControls
      filterState={filterState}
      availableGenres={availableGenres}
      onSortChange={(sort) => updateFilters({ sort })}
      onMediaTypeChange={(mediaType) => updateFilters({ mediaType })}
      onGenreChange={(genres) => updateFilters({ genres })}
      onMinRatingChange={(minRating) => updateFilters({ minRating })}
      onSearchChange={(search) => updateFilters({ search })}
      onClearFilters={clearFilters}
      hasActiveFilters={hasActiveFilters}
      layout="horizontal"
    />
  ), [filterState, availableGenres, updateFilters, clearFilters, hasActiveFilters]);

  const mobileFilterControls = useMemo(() => (
    <FilterControls
      filterState={filterState}
      availableGenres={availableGenres}
      onSortChange={(sort) => updateFilters({ sort })}
      onMediaTypeChange={(mediaType) => updateFilters({ mediaType })}
      onGenreChange={(genres) => updateFilters({ genres })}
      onMinRatingChange={(minRating) => updateFilters({ minRating })}
      onSearchChange={(search) => updateFilters({ search })}
      onClearFilters={clearFilters}
      hasActiveFilters={hasActiveFilters}
      layout="vertical"
    />
  ), [filterState, availableGenres, updateFilters, clearFilters, hasActiveFilters]);

  const handleGenreSelect = useCallback(
    (genre: string | null) => updateFilters({ genres: genre ? [genre] : [] }),
    [updateFilters]
  );

  const openAddModal = useCallback(() => setIsModalOpen(true), []);

  const libraryTitle = hasActiveFilters ? 'Filtered results' : 'Recently watched';

  return (
    <div className="relative min-h-dvh text-text-primary">
      <BackgroundEffect />
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: '#151a20',
            border: '1px solid var(--border-default)',
            color: 'var(--text-primary)',
          },
        }}
      />

      <Header
        user={user}
        onAuthChange={handleAuthChange}
        onAdd={isAdminUser ? openAddModal : undefined}
        hasActiveFilters={hasActiveFilters}
        filterControls={mobileFilterControls}
        navbarFilterControls={navbarFilterControls}
      />

      <main className="shell relative z-10 pb-[var(--gutter)] pt-4 md:pt-6">
        <FavoritesCarousel
          favorites={filteredFavorites}
          isAdmin={isAdminUser}
          isLoading={isLoading}
          isFiltered={hasActiveFilters}
          onToggleFavorite={isAdminUser ? handleToggleFavorite : undefined}
          onRatingChange={isAdminUser ? handleRatingChange : undefined}
          onViewDetails={setSelectedMovie}
        />

        {/* One sheet of glass: the readout and the library share its edges */}
        <div className="glass-sheet rim mt-5">
          <StatisticsPanel
            movies={movies}
            isLoading={isLoading}
            activeGenre={filterState.genres[0]}
            onGenreSelect={handleGenreSelect}
          />

          <section aria-labelledby="library-title" className="border-t border-border-subtle p-[var(--pad)]">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="library-title" className="font-display text-base">
                {libraryTitle}
              </h2>
              {!isLoading && !moviesError && (
                <p className="text-sm text-text-secondary">
                  {filteredMovies.length} {filteredMovies.length === 1 ? 'title' : 'titles'}
                </p>
              )}
            </div>

            {moviesError ? (
              <p className="py-16 text-center text-sm text-red-300">
                The collection could not be loaded. Refresh the page to try again.
              </p>
            ) : isLoading || filteredMovies.length > 0 ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(136px,1fr))] gap-x-4 gap-y-6 md:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] md:gap-x-6 md:gap-y-8">
                {isLoading
                  ? Array.from({ length: 12 }, (_, i) => (
                      <div key={i} className="shimmer aspect-[2/3] rounded-[10px]" />
                    ))
                  : filteredMovies.map((movie, index) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        isAdmin={isAdminUser}
                        onDelete={isAdminUser ? handleDelete : undefined}
                        onToggleFavorite={isAdminUser ? handleToggleFavorite : undefined}
                        onRatingChange={isAdminUser ? handleRatingChange : undefined}
                        onViewDetails={setSelectedMovie}
                        priority={index < 8}
                      />
                    ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 py-16 text-center text-text-secondary">
                <p>{hasActiveFilters ? 'Nothing matches these filters.' : 'Nothing logged yet.'}</p>
                {hasActiveFilters ? (
                  <button type="button" onClick={clearFilters} className="btn text-text-primary">
                    Clear filters
                  </button>
                ) : (
                  isAdminUser && (
                    <button type="button" onClick={openAddModal} className="btn btn-chrome">
                      Log your first title
                    </button>
                  )
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      {isAdminUser && (
        <AddMovieModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onMovieAdded={handleMovieAdded}
          mutation={addMovieMutation}
        />
      )}

      <MovieDetailsModal
        movie={selectedMovie}
        isOpen={!!selectedMovie}
        onClose={() => setSelectedMovie(null)}
        isAdmin={isAdminUser}
        onRatingChange={isAdminUser ? handleRatingChange : undefined}
      />
    </div>
  );
}

// Wrap in Suspense for useSearchParams
export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-2 border-text-primary border-t-transparent animate-spin" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
