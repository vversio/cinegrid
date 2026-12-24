'use client';

import { useState, memo } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  rating: number | null;
  onRatingChange?: (rating: number) => void;
  readOnly?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  xs: 11,
  sm: 13,
  md: 18,
  lg: 22,
};

const STARS = [1, 2, 3, 4, 5];

const starClass = (filled: boolean) =>
  filled ? 'fill-[#e6edf4] text-[#e6edf4]' : 'fill-white/15 text-transparent';

const StarRating = memo(function StarRating({
  rating,
  onRatingChange,
  readOnly = false,
  size = 'md',
  className,
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const starSize = sizeMap[size];

  if (readOnly || !onRatingChange) {
    return (
      <span
        role="img"
        aria-label={rating ? `Rated ${rating} out of 5` : 'Not rated'}
        className={cn('inline-flex gap-px', className)}
      >
        {STARS.map((star) => (
          <Star key={star} size={starSize} className={starClass(star <= (rating ?? 0))} />
        ))}
      </span>
    );
  }

  const displayRating = hoverRating ?? rating ?? 0;

  return (
    <span className={cn('inline-flex', className)} onMouseLeave={() => setHoverRating(null)}>
      {STARS.map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onRatingChange(star)}
          onMouseEnter={() => setHoverRating(star)}
          aria-label={`Rate ${star} out of 5`}
          className="rounded-sm px-px py-1"
        >
          <Star size={starSize} className={starClass(star <= displayRating)} />
        </button>
      ))}
    </span>
  );
});

export default StarRating;
