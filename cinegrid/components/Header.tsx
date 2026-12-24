'use client';

import { useEffect, useRef, useState } from 'react';
import type { FilterState, MediaFilter, SortOption } from '@/hooks/useFilters';
import { cn } from '@/lib/utils';

interface HeaderProps {
  filterState: FilterState;
  genres: string[];
  hasActiveFilters: boolean;
  updateFilters: (updates: Partial<FilterState>) => void;
  clearFilters: () => void;
  isAdmin: boolean;
  onAdd: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function Header({
  filterState,
  genres,
  hasActiveFilters,
  updateFilters,
  clearFilters,
  isAdmin,
  onAdd,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  // Only narrow screens fold the filters away
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="header">
      <h1>
        Cine<span>Grid</span>
      </h1>

      <div className={cn('filters', isOpen && 'is-open')} id="filters">
        <SearchField value={filterState.search} onChange={(search) => updateFilters({ search })} />
        <Select
          label="Sort"
          value={filterState.sort}
          onChange={(sort) => updateFilters({ sort: sort as SortOption })}
          options={[
            ['recent', 'Newest'],
            ['oldest', 'Oldest'],
            ['rating-desc', 'Top rated'],
            ['title-asc', 'A to Z'],
            ['title-desc', 'Z to A'],
          ]}
        />
        <Select
          label="Type"
          value={filterState.mediaType}
          onChange={(type) => updateFilters({ mediaType: type as MediaFilter })}
          options={[
            ['all', 'All'],
            ['movie', 'Movies'],
            ['series', 'Series'],
          ]}
        />
        <Select
          label="Genre"
          value={filterState.genres[0] ?? ''}
          onChange={(genre) => updateFilters({ genres: genre ? [genre] : [] })}
          options={[['', 'All'], ...genres.map((g): [string, string] => [g, g])]}
        />
        <Select
          label="Rating"
          value={filterState.minRating?.toString() ?? ''}
          onChange={(rating) => updateFilters({ minRating: rating ? Number(rating) : null })}
          options={[
            ['', 'Any'],
            ['5', '5 stars'],
            ['4', '4 and up'],
            ['3', '3 and up'],
            ['2', '2 and up'],
            ['1', '1 and up'],
          ]}
        />
        {hasActiveFilters && (
          <button type="button" className="btn" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      <div className="account">
        <button
          type="button"
          className={cn('btn filters-toggle', hasActiveFilters && 'is-set')}
          aria-expanded={isOpen}
          aria-controls="filters"
          onClick={() => setIsOpen((open) => !open)}
        >
          Filters
        </button>
        {isAdmin && (
          <button type="button" className="btn btn-solid" onClick={onAdd}>
            Log a title
          </button>
        )}
        <button type="button" className="link" onClick={isAdmin ? onSignOut : onSignIn}>
          {isAdmin ? 'Sign out' : 'by vversio'}
        </button>
      </div>
    </header>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className={cn('select', value !== options[0][0] && 'is-set')}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);

  // "/" jumps to search from anywhere that is not already a text field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey) return;
      if ((e.target as HTMLElement).closest('input, select, textarea, dialog')) return;
      e.preventDefault();
      ref.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <input
      ref={ref}
      type="search"
      className="field"
      aria-label="Search titles"
      placeholder="Search titles"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
