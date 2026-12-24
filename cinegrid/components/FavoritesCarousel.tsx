'use client';

import { useEffect, useRef, useState, memo } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import TmdbImage from '@/components/TmdbImage';
import StarRating from '@/components/StarRating';
import { PosterFallback } from '@/components/MovieCard';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface FavoritesCarouselProps {
  favorites: WatchedMovie[];
  isAdmin?: boolean;
  isLoading?: boolean;
  isFiltered?: boolean;
  onToggleFavorite?: (id: string) => void;
  onRatingChange?: (id: string, rating: number) => void;
  onViewDetails?: (movie: WatchedMovie) => void;
}

const SIDE_CARDS = 5; // covers drawn on each side of the front one
const MIN_TO_LOOP = 7; // below this a loop would visibly fly covers across
const AUTOPLAY_MS = 4500;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Coverflow of favorites. `position` is a continuous index: whole numbers put a
 * cover at the front, fractions appear only while dragging.
 */
const FavoritesCarousel = memo(function FavoritesCarousel({
  favorites,
  isAdmin = false,
  isLoading = false,
  isFiltered = false,
  onToggleFavorite,
  onRatingChange,
  onViewDetails,
}: FavoritesCarouselProps) {
  const [position, setPosition] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHeld, setIsHeld] = useState(false); // hovered or focused
  const [hasInteracted, setHasInteracted] = useState(false);
  const [width, setWidth] = useState(1200);

  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number } | null>(null);
  const didDrag = useRef(false);

  const count = favorites.length;
  const loops = count >= MIN_TO_LOOP;
  // Favorites can shrink under us (filters, deletes)
  const current = loops || count === 0 ? position : Math.min(position, count - 1);
  const frontIndex = count ? mod(Math.round(current), count) : 0;
  const front = favorites[frontIndex];

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Drifts until the visitor takes over
  useEffect(() => {
    if (count < 2 || isHeld || isDragging || hasInteracted) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      setPosition((p) => (!loops && p >= count - 1 ? 0 : p + 1));
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [count, loops, isHeld, isDragging, hasInteracted]);

  const clamp = (p: number) => (loops ? p : Math.max(0, Math.min(count - 1, p)));
  const goTo = (p: number) => {
    setHasInteracted(true);
    setPosition(clamp(p));
  };

  const cardWidth = width < 640 ? 168 : 212;
  const cardHeight = cardWidth * 1.5;
  const firstStep = cardWidth * 0.76;
  const step = Math.max(cardWidth * 0.3, Math.min(cardWidth * 0.56, (width / 2 - firstStep - cardWidth * 0.3) / (SIDE_CARDS - 1)));

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, from: current };
    didDrag.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (!didDrag.current) {
      if (Math.abs(dx) < 6) return;
      // Capture only once it is really a drag, so plain clicks still reach covers
      didDrag.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      setHasInteracted(true);
    }
    setPosition(clamp(drag.current.from - dx / (cardWidth * 0.6)));
  };

  const handlePointerEnd = () => {
    drag.current = null;
    if (!isDragging) return;
    setIsDragging(false);
    setPosition((p) => Math.round(p));
  };

  const showEmpty = !isLoading && count === 0;

  return (
    <section
      aria-label="Favorites"
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      <div
        ref={stageRef}
        className="relative touch-pan-y select-none overflow-hidden"
        style={{
          height: cardHeight + 116,
          perspective: 1000,
          perspectiveOrigin: `50% ${cardHeight / 2}px`,
          maskImage: 'linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)',
          cursor: count > 1 ? (isDragging ? 'grabbing' : 'grab') : undefined,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (!didDrag.current) return;
          e.stopPropagation();
          e.preventDefault();
          didDrag.current = false;
        }}
      >
        {(isLoading || showEmpty) && (
          <div
            className="absolute left-1/2 top-4 -translate-x-1/2"
            style={{ width: cardWidth, height: cardHeight }}
          >
            {isLoading ? (
              <div className="shimmer h-full rounded-xl" />
            ) : (
              <div className="glass-sheet rim flex h-full flex-col items-center justify-center gap-3 rounded-xl p-5 text-center text-sm text-text-secondary">
                <Heart size={22} />
                {isFiltered ? 'No favorites match these filters' : 'Favorites will stand here'}
              </div>
            )}
          </div>
        )}

        {favorites.map((movie, index) => {
          let offset = index - current;
          if (loops) offset = mod(offset + count / 2, count) - count / 2;
          const distance = Math.abs(offset);
          if (distance > SIDE_CARDS + 1.5) return null;

          const side = Math.sign(offset);
          const near = Math.min(distance, 1);
          const x = side * (near * firstStep + Math.max(0, distance - 1) * step);
          const isFront = index === frontIndex;

          return (
            <button
              key={movie.id}
              type="button"
              tabIndex={isFront ? 0 : -1}
              aria-label={isFront ? `${movie.title}, view details` : `Bring ${movie.title} to front`}
              onClick={() => (isFront ? onViewDetails?.(movie) : goTo(Math.round(current + offset)))}
              className="absolute left-1/2 top-4 rounded-xl"
              style={{
                width: cardWidth,
                height: cardHeight,
                marginLeft: -cardWidth / 2,
                transform: `translateX(${x}px) translateZ(${near * -110}px) rotateY(${side * near * -48}deg)`,
                opacity: distance > SIDE_CARDS + 0.5 ? 0 : 1,
                zIndex: 50 - Math.round(distance * 2),
                transition: isDragging ? 'none' : 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease',
                WebkitBoxReflect: 'below 3px linear-gradient(transparent 62%, rgba(0,0,0,0.38))',
              }}
            >
              <span
                className="block h-full w-full rounded-xl p-[3px] shadow-[0_18px_50px_rgba(0,0,0,0.6)]"
                style={{ background: isFront ? 'var(--prism)' : 'linear-gradient(135deg, #8b98a6, #2a323b 45%, #6d7986)' }}
              >
                <span className="relative block h-full w-full overflow-hidden rounded-[9px] bg-bg-secondary">
                  <TmdbImage
                    path={movie.poster_path}
                    alt=""
                    variant="poster"
                    fill
                    sizes="212px"
                    priority={index < 5}
                    mediaType={movie.media_type}
                    fallback={<PosterFallback title={movie.title} />}
                  />
                  <span
                    className="absolute inset-0 bg-black transition-opacity duration-500"
                    style={{ opacity: Math.min(0.7, near * 0.22 + distance * 0.08) }}
                  />
                  <span className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0.06)_32%,transparent_33%)]" />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Nameplate, sitting over the reflections */}
      <div className="relative z-10 -mt-[84px] flex min-h-[96px] items-center justify-between gap-4 md:justify-center md:gap-10">
        {front && (
          <>
            <button
              type="button"
              className={cn('btn btn-icon', count < 2 && 'invisible')}
              onClick={() => goTo(Math.round(current) - 1)}
              disabled={!loops && frontIndex === 0}
              aria-label="Previous favorite"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="relative min-w-0 flex-1 text-center md:max-w-[720px]">
              {/* Shade that keeps the text readable when a highlight drifts behind it */}
              <div className="absolute -inset-x-10 -inset-y-5 -z-10 bg-[radial-gradient(closest-side,rgba(3,5,8,0.92),rgba(3,5,8,0.7)_55%,transparent)]" />
              <h2 className="chrome-text line-clamp-2 text-balance text-lg leading-tight md:line-clamp-1 md:text-[30px] md:leading-[1.3]">
                {front.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-text-primary">
                <span>{front.genre}</span>
                <span>Watched {formatWatchedDate(front.watched_date)}</span>
                {(front.user_rating !== null || isAdmin) && (
                  <StarRating
                    rating={front.user_rating}
                    onRatingChange={onRatingChange && ((rating) => onRatingChange(front.id, rating))}
                    readOnly={!isAdmin}
                    size="sm"
                  />
                )}
                {isAdmin && onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(front.id)}
                    aria-label={`Remove ${front.title} from favorites`}
                    className="p-1 text-text-primary"
                  >
                    <Heart size={15} className="fill-current" />
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              className={cn('btn btn-icon', count < 2 && 'invisible')}
              onClick={() => goTo(Math.round(current) + 1)}
              disabled={!loops && frontIndex === count - 1}
              aria-label="Next favorite"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>
    </section>
  );
});

export default FavoritesCarousel;
