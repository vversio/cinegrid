'use client';

import { useState } from 'react';
import { PatternArt, PosterArt } from '@/components/Art';
import Stars from '@/components/Stars';
import { planet } from '@/lib/glyphs';
import { cn, formatWatchedDate } from '@/lib/utils';
import type { WatchedMovie } from '@/lib/types';

interface HeroProps {
  favorites: WatchedMovie[];
  isLoading: boolean;
  isAdmin: boolean;
  onOpen: (movie: WatchedMovie) => void;
  onRate?: (movie: WatchedMovie, rating: number) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onAdd: () => void;
}

const MAX_NODES = 15;

// The orbit: a quadratic curve in percent of the poster
const ORBIT = [
  [-4, 34],
  [46, -8],
  [104, 52],
];

function orbitPoint(t: number) {
  const mix = (axis: 0 | 1) =>
    (1 - t) ** 2 * ORBIT[0][axis] + 2 * t * (1 - t) * ORBIT[1][axis] + t ** 2 * ORBIT[2][axis];
  return { left: `${mix(0)}%`, top: `${mix(1)}%` };
}

/** Splits a title into one to three balanced lines and sizes it to the poster. */
function layoutTitle(title: string) {
  const words = title.split(' ');
  let best = { lines: [title], longest: title.length };
  for (let n = 2; n <= Math.min(3, words.length); n++) {
    const target = title.length / n;
    const lines: string[] = [''];
    words.forEach((word) => {
      const line = lines[lines.length - 1];
      const next = line ? `${line} ${word}` : word;
      if (line && lines.length < n && next.length > target * 1.15) lines.push(word);
      else lines[lines.length - 1] = next;
    });
    const longest = Math.max(...lines.map((l) => l.length));
    // Another line has to earn its width
    if (longest < best.longest * 0.78 && best.longest > 11) best = { lines, longest };
  }
  return best;
}

export default function Hero({
  favorites,
  isLoading,
  isAdmin,
  onOpen,
  onRate,
  onSignIn,
  onSignOut,
  onAdd,
}: HeroProps) {
  const [index, setIndex] = useState(0);
  const count = favorites.length;
  const current = count ? ((index % count) + count) % count : 0;
  const movie: WatchedMovie | undefined = favorites[current];

  const nodes = Math.min(count, MAX_NODES);
  const firstNode = Math.max(0, Math.min(count - nodes, current - Math.floor(nodes / 2)));

  const heading = movie?.title ?? (isLoading ? 'Loading' : 'No favorites yet');
  const { lines, longest } = layoutTitle(heading);

  return (
    <header className="hero">
      <div className="hero-art">
        {movie && <PosterArt path={movie.poster_path} title={movie.title} cols={104} ratio={1.3} tuneIn />}
      </div>

      <div className="hero-panel">
        <PatternArt cols={110} ratio={1.25} mode="ascii" pattern={planet} className="hero-planet" />
        <h2 className="hero-title" style={{ '--len': Math.max(longest, 5), '--lines': lines.length } as React.CSSProperties}>
          {lines.map((line, i) => (
            <span key={i}>{line} </span>
          ))}
        </h2>
      </div>

      <div className="hero-bar">
        <p className="hidden md:block">Movies and series I recently watched</p>
        <h1 aria-label="CineGrid">
          <span aria-hidden>Cine</span>
          <span aria-hidden>Grid</span>
        </h1>
        <div className="hero-account">
          {isAdmin && (
            <button type="button" className="btn btn-solid" onClick={onAdd}>
              Log a title
            </button>
          )}
          <button type="button" className="link" onClick={isAdmin ? onSignOut : onSignIn}>
            {isAdmin ? 'Sign out' : 'by vversio'}
          </button>
        </div>
      </div>

      <div className="orbit">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={`M${ORBIT[0]} Q${ORBIT[1]} ${ORBIT[2]}`} />
          <ellipse cx="0" cy="104" rx="72" ry="38" />
        </svg>
        <div role="group" aria-label="Favorites">
          {favorites.slice(firstNode, firstNode + nodes).map((fav, i) => {
            const isCurrent = firstNode + i === current;
            return (
              <button
                key={fav.id}
                type="button"
                title={fav.title}
                aria-label={fav.title}
                aria-pressed={isCurrent}
                className={cn('node', isCurrent && 'is-current')}
                style={orbitPoint(nodes === 1 ? 0.3 : 0.07 + (i / (nodes - 1)) * 0.86)}
                onClick={() => setIndex(firstNode + i)}
              />
            );
          })}
        </div>
      </div>

      <div className="hero-info">
        {movie && (
          <>
            <dl>
              <div>
                <dt>Favorite</dt>
                <dd>
                  {current + 1} of {count}
                </dd>
              </div>
              <div>
                <dt>Genre</dt>
                <dd>{movie.genre}</dd>
              </div>
              <div>
                <dt>Watched</dt>
                <dd>{formatWatchedDate(movie.watched_date)}</dd>
              </div>
              <div>
                <dt>Rating</dt>
                <dd>
                  <Stars rating={movie.user_rating} onRate={onRate && ((r) => onRate(movie, r))} />
                </dd>
              </div>
            </dl>
            <div className="flex gap-2">
              <button type="button" className="btn btn-solid" onClick={() => onOpen(movie)}>
                Open
              </button>
              {count > 1 && (
                <>
                  <button type="button" className="btn" onClick={() => setIndex(current - 1)}>
                    Previous
                  </button>
                  <button type="button" className="btn" onClick={() => setIndex(current + 1)}>
                    Next
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
