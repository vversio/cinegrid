import { cn } from '@/lib/utils';

interface StarsProps {
  rating: number | null;
  /** Makes the stars clickable */
  onRate?: (rating: number) => void;
  className?: string;
}

const FIVE = [1, 2, 3, 4, 5];

export default function Stars({ rating, onRate, className }: StarsProps) {
  const value = rating ?? 0;

  if (!onRate) {
    return (
      <span role="img" aria-label={rating ? `Rated ${rating} out of 5` : 'Not rated'} className={cn('stars', className)}>
        {'★'.repeat(value)}
        <span className="off">{'★'.repeat(5 - value)}</span>
      </span>
    );
  }

  return (
    <span className={cn('stars', className)}>
      {FIVE.map((n) => (
        <button
          key={n}
          type="button"
          className={n > value ? 'off' : undefined}
          aria-label={`Rate ${n} out of 5`}
          onClick={() => onRate(n)}
        >
          ★
        </button>
      ))}
    </span>
  );
}
