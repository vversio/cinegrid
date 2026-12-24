'use client';

import { X } from 'lucide-react';
import ExpandingSelect from '@/components/ui/ExpandingSelect';
import SearchBar from '@/components/SearchBar';
import { cn } from '@/lib/utils';
import type { SortOption, MediaFilter, FilterState } from '@/hooks/useFilters';

interface FilterControlsProps {
  filterState: FilterState;
  availableGenres: string[];
  onSortChange: (sort: SortOption) => void;
  onMediaTypeChange: (mediaType: MediaFilter) => void;
  onGenreChange: (genres: string[]) => void;
  onMinRatingChange: (rating: number | null) => void;
  onSearchChange: (search: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  className?: string;
  layout?: 'horizontal' | 'vertical';
}

// Sentinel values for "clear" options
const ALL_GENRES = '__all_genres__';
const ANY_RATING = '__any_rating__';

export default function FilterControls({
  filterState,
  availableGenres,
  onSortChange,
  onMediaTypeChange,
  onGenreChange,
  onMinRatingChange,
  onSearchChange,
  onClearFilters,
  hasActiveFilters,
  className,
  layout = 'horizontal',
}: FilterControlsProps) {
  const containerClass = cn(
    layout === 'horizontal' ? 'flex w-full max-w-[860px] items-center gap-2' : 'flex flex-col gap-3',
    className
  );

  // Convert genre filter value for Select component
  const genreValue = filterState.genres[0] || ALL_GENRES;
  
  // Convert rating filter value for Select component
  const ratingValue = filterState.minRating?.toString() || ANY_RATING;

  // Sort options
  const sortOptions = [
    { value: 'recent', label: 'Recent' },
    { value: 'title-asc', label: 'Title A-Z' },
    { value: 'title-desc', label: 'Title Z-A' },
    { value: 'rating-desc', label: 'Rating' },
    { value: 'release-date', label: 'Release Date' },
  ];

  // Media type options
  const mediaTypeOptions = [
    { value: 'all', label: 'All' },
    { value: 'movie', label: 'Movies' },
    { value: 'series', label: 'Series' },
  ];

  // Genre options
  const genreOptions = [
    { value: ALL_GENRES, label: 'All' },
    ...availableGenres.map(genre => ({ value: genre, label: genre })),
  ];

  // Rating options
  const ratingOptions = [
    { value: ANY_RATING, label: 'Any' },
    { value: '1', label: '1+ Stars' },
    { value: '2', label: '2+ Stars' },
    { value: '3', label: '3+ Stars' },
    { value: '4', label: '4+ Stars' },
    { value: '5', label: '5 Stars' },
  ];

  return (
    <div className={containerClass}>
      {/* Search */}
      <SearchBar
        value={filterState.search}
        onChange={onSearchChange}
        placeholder="Search titles"
        className={layout === 'vertical' ? 'w-full' : 'min-w-0 flex-1'}
      />

      {/* Sort */}
      <ExpandingSelect
        value={filterState.sort}
        onValueChange={(v) => onSortChange(v as SortOption)}
        options={sortOptions}
        label="Sort"
        className={layout === 'vertical' ? 'w-full' : 'w-[146px] shrink-0'}
      />

      {/* Media Type Filter */}
      <ExpandingSelect
        value={filterState.mediaType}
        onValueChange={(v) => onMediaTypeChange(v as MediaFilter)}
        options={mediaTypeOptions}
        label="Type"
        className={layout === 'vertical' ? 'w-full' : 'w-[136px] shrink-0'}
      />

      {/* Genre Filter */}
      {availableGenres.length > 0 && (
        <ExpandingSelect
          value={genreValue}
          onValueChange={(v) => onGenreChange(v === ALL_GENRES ? [] : [v])}
          options={genreOptions}
          label="Genre"
          className={layout === 'vertical' ? 'w-full' : 'w-[158px] shrink-0'}
        />
      )}

      {/* Min Rating Filter */}
      <ExpandingSelect
        value={ratingValue}
        onValueChange={(v) => onMinRatingChange(v === ANY_RATING ? null : parseInt(v, 10))}
        options={ratingOptions}
        label="Rating"
        className={layout === 'vertical' ? 'w-full' : 'w-[160px] shrink-0'}
      />

      {/* Holds its space in the bar so the controls never shift */}
      {(hasActiveFilters || layout === 'horizontal') && (
        <button
          type="button"
          onClick={onClearFilters}
          aria-label="Clear filters"
          className={cn('btn', layout === 'horizontal' && '!w-9 shrink-0 !p-0', !hasActiveFilters && 'invisible')}
        >
          <X size={15} />
          {layout === 'vertical' && 'Clear filters'}
        </button>
      )}
    </div>
  );
}
