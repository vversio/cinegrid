'use client';

import { useState, memo } from 'react';
import { Heart, Trash2 } from 'lucide-react';
import TmdbImage from '@/components/TmdbImage';
import StarRating from '@/components/StarRating';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface MovieCardProps {
  movie: WatchedMovie;
  isAdmin?: boolean;
  onDelete?: (id: string) => void;
  onToggleFavorite?: (id: string) => void;
  onRatingChange?: (id: string, rating: number) => void;
  onViewDetails?: (movie: WatchedMovie) => void;
  priority?: boolean;
}

/** One log entry: poster on top, title, date and rating always readable below. */
const MovieCard = memo(function MovieCard({
  movie,
  isAdmin = false,
  onDelete,
  onToggleFavorite,
  onRatingChange,
  onViewDetails,
  priority = false,
}: MovieCardProps) {
  const [isBusy, setIsBusy] = useState(false);

  const run = async (action?: (id: string) => void) => {
    if (!action || isBusy) return;
    setIsBusy(true);
    try {
      await action(movie.id);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = () => {
    if (!confirm('Remove this from your watched list?')) return;
    run(onDelete);
  };

  return (
    <article className="group min-w-0">
      <div className="rim relative aspect-[2/3] overflow-hidden rounded-[10px] bg-bg-secondary shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
        <TmdbImage
          path={movie.poster_path}
          alt=""
          variant="poster"
          fill
          className="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          sizes="(max-width: 640px) 45vw, 220px"
          priority={priority}
          mediaType={movie.media_type}
          fallback={<PosterFallback title={movie.title} />}
        />

        {/* Light sliding across the glass */}
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full" />

        <button
          type="button"
          onClick={() => onViewDetails?.(movie)}
          aria-label={`${movie.title}, view details`}
          className="absolute inset-0 rounded-[10px] focus-visible:-outline-offset-2"
        />

        {movie.media_type === 'series' && (
          <span className="glass pointer-events-none absolute left-2 top-2 rounded-full px-2 py-0.5 text-xs font-medium">
            Series
          </span>
        )}

        <div className="absolute right-2 top-2 z-[2] flex gap-1.5">
          {isAdmin && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isBusy}
              aria-label={`Delete ${movie.title}`}
              className="glass flex size-8 items-center justify-center rounded-full opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <Trash2 size={14} />
            </button>
          )}
          {isAdmin ? (
            <button
              type="button"
              onClick={() => run(onToggleFavorite)}
              disabled={isBusy}
              aria-pressed={movie.is_favorite}
              aria-label={`Favorite ${movie.title}`}
              className={cn(
                'glass flex size-8 items-center justify-center rounded-full transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100',
                !movie.is_favorite && 'opacity-0'
              )}
            >
              <Heart size={14} className={movie.is_favorite ? 'fill-current' : ''} />
            </button>
          ) : (
            movie.is_favorite && (
              <span
                role="img"
                aria-label="Favorite"
                className="glass pointer-events-none flex size-7 items-center justify-center rounded-full"
              >
                <Heart size={12} className="fill-current" />
              </span>
            )
          )}
        </div>
      </div>

      <h3 className="mt-3 truncate text-[15px] font-medium leading-5" title={movie.title}>
        {movie.title}
      </h3>
      <div className="mt-1 flex h-6 items-center justify-between gap-2 text-[13px] text-text-secondary">
        <time dateTime={movie.watched_date} className="truncate">
          {formatWatchedDate(movie.watched_date)}
        </time>
        {(movie.user_rating !== null || isAdmin) && (
          <StarRating
            rating={movie.user_rating}
            onRatingChange={onRatingChange && ((rating) => onRatingChange(movie.id, rating))}
            readOnly={!isAdmin}
            size="xs"
            className="shrink-0"
          />
        )}
      </div>
    </article>
  );
});

export function PosterFallback({ title }: { title: string }) {
  return (
    <div className="flex h-full w-full items-end bg-gradient-to-br from-[#3a444f] via-[#151a20] to-[#262e37] p-4">
      <span className="chrome-text line-clamp-4 text-sm leading-snug">{title}</span>
    </div>
  );
}

export default MovieCard;
