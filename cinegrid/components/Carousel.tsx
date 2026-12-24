'use client';

import { useEffect, useRef, useState } from 'react';
import Poster from '@/components/Poster';
import Sky from '@/components/Sky';
import Stars from '@/components/Stars';
import { useDepth } from '@/hooks/useDepth';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface CarouselProps {
  favorites: WatchedMovie[];
  isLoading: boolean;
  onOpen: (movie: WatchedMovie) => void;
  onRate?: (movie: WatchedMovie, rating: number) => void;
}

const SIDE_COVERS = 3; // drawn on each side of the front one
const MIN_TO_LOOP = SIDE_COVERS * 2 + 2; // below this a loop would visibly fly covers across
const AUTOPLAY_MS = 5000;
const MAX_NODES = 13;

const mod = (n: number, m: number) => ((n % m) + m) % m;

// The orbit above the covers: a quadratic curve in percent of the scene
const ORBIT = [
  [-4, 31],
  [50, -14],
  [104, 31],
];

function orbitPoint(t: number) {
  const mix = (axis: 0 | 1) =>
    (1 - t) ** 2 * ORBIT[0][axis] + 2 * t * (1 - t) * ORBIT[1][axis] + t ** 2 * ORBIT[2][axis];
  return { left: `${mix(0)}%`, top: `${mix(1)}%` };
}

/**
 * Coverflow of favorites under an orbit that has one node per favorite.
 * `position` is a continuous index: fractions appear only while dragging.
 */
export default function Carousel({ favorites, isLoading, onOpen, onRate }: CarouselProps) {
  const [position, setPosition] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHeld, setIsHeld] = useState(false); // hovered or focused
  const [hasInteracted, setHasInteracted] = useState(false);

  const drag = useRef<{ x: number; from: number; step: number } | null>(null);
  const didDrag = useRef(false);
  const section = useRef<HTMLElement>(null);
  const motion = useDepth(section, position);

  const count = favorites.length;
  const loops = count >= MIN_TO_LOOP;
  // Favorites can shrink under us
  const current = loops || count === 0 ? position : Math.min(position, count - 1);
  const frontIndex = count ? mod(Math.round(current), count) : 0;
  const front: WatchedMovie | undefined = favorites[frontIndex];

  const nodes = Math.min(count, MAX_NODES);
  const firstNode = Math.max(0, Math.min(count - nodes, frontIndex - Math.floor(nodes / 2)));

  // Drifts until the visitor takes over
  useEffect(() => {
    if (count < 2 || isHeld || isDragging || hasInteracted) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setPosition((p) => (!loops && p >= count - 1 ? 0 : p + 1));
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [count, loops, isHeld, isDragging, hasInteracted]);

  const clamp = (p: number) => (loops ? p : Math.max(0, Math.min(count - 1, p)));
  /** Signed distance from the front, taking the short way round when looping */
  const offsetOf = (index: number) => (loops ? mod(index - current + count / 2, count) - count / 2 : index - current);
  const goTo = (p: number) => {
    setHasInteracted(true);
    setPosition(clamp(Math.round(p)));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, from: current, step: e.currentTarget.clientHeight * 0.4 };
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
    setPosition(clamp(drag.current.from - dx / drag.current.step));
  };

  const handlePointerEnd = () => {
    drag.current = null;
    if (!isDragging) return;
    setIsDragging(false);
    setPosition((p) => Math.round(p));
  };

  return (
    <section
      ref={section}
      className="system"
      aria-label="Favorites"
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      <Sky motion={motion} />
      <svg className="system-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d={`M${ORBIT[0]} Q${ORBIT[1]} ${ORBIT[2]}`} />
        <path d="M-4,78 Q46,44 104,-6" />
      </svg>

      <div className="system-nodes" role="group" aria-label="Jump to a favorite">
        {favorites.slice(firstNode, firstNode + nodes).map((movie, i) => {
          const index = firstNode + i;
          return (
            <button
              key={movie.id}
              type="button"
              title={movie.title}
              aria-label={movie.title}
              aria-pressed={index === frontIndex}
              className={cn('node', index === frontIndex && 'is-current')}
              style={orbitPoint(nodes === 1 ? 0.5 : 0.08 + (i / (nodes - 1)) * 0.84)}
              onClick={() => goTo(current + offsetOf(index))}
            />
          );
        })}
      </div>

      <div
        className={cn('covers', count > 1 && 'can-drag', isDragging && 'is-dragging')}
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
        {count === 0 && <p className="cover is-empty">{isLoading ? '' : 'Your favorites will orbit here'}</p>}
        {favorites.map((movie, index) => {
          const offset = offsetOf(index);
          const distance = Math.abs(offset);
          if (distance > SIDE_COVERS + 1) return null;

          const side = Math.sign(offset);
          const near = Math.min(distance, 1);
          const isFront = index === frontIndex;
          return (
            <button
              key={movie.id}
              type="button"
              tabIndex={isFront ? 0 : -1}
              aria-label={isFront ? `Open ${movie.title}` : `Bring ${movie.title} to front`}
              onClick={() => (isFront ? onOpen(movie) : goTo(current + offset))}
              className={cn('cover', isFront && 'is-front')}
              style={{
                transform: `translateX(${side * (near * 78 + Math.max(0, distance - 1) * 52)}%) translateZ(${near * -110}px) rotateY(${side * near * -44}deg)${isFront ? ' rotateX(calc(var(--py) * -7deg)) rotateY(calc(var(--px) * 9deg))' : ''}`,
                opacity: distance > SIDE_COVERS + 0.5 ? 0 : 1,
                zIndex: 50 - Math.round(distance * 2),
              }}
            >
              <Poster path={movie.poster_path} title={movie.title} sizes="212px" priority={index < 2} />
              <span className="cover-shade" style={{ opacity: Math.min(0.6, near * 0.2 + distance * 0.1) }} />
            </button>
          );
        })}
      </div>

      <div className="nameplate">
        {front ? (
          <>
            <button
              type="button"
              className={cn('btn', count < 2 && 'invisible')}
              disabled={!loops && frontIndex === 0}
              onClick={() => goTo(current - 1)}
            >
              Previous
            </button>
            <div>
              <h2>{front.title}</h2>
              <p>
                <span>{front.genre}</span>
                <span>Watched {formatWatchedDate(front.watched_date)}</span>
                {(front.user_rating !== null || onRate) && (
                  <Stars rating={front.user_rating} onRate={onRate && ((r) => onRate(front, r))} />
                )}
              </p>
            </div>
            <button
              type="button"
              className={cn('btn', count < 2 && 'invisible')}
              disabled={!loops && frontIndex === count - 1}
              onClick={() => goTo(current + 1)}
            >
              Next
            </button>
          </>
        ) : (
          <h2>{isLoading ? 'Loading' : 'No favorites yet'}</h2>
        )}
      </div>
    </section>
  );
}
