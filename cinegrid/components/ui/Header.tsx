'use client';

import { useState, memo } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import AuthButton from '@/components/AuthButton';
import type { User } from '@supabase/supabase-js';

interface HeaderProps {
  user: User | null;
  onAuthChange: () => void;
  /** Only passed when the visitor is allowed to add titles */
  onAdd?: () => void;
  hasActiveFilters: boolean;
  filterControls: React.ReactNode;
  navbarFilterControls: React.ReactNode;
}

const Header = memo(function Header({
  user,
  onAuthChange,
  onAdd,
  hasActiveFilters,
  filterControls,
  navbarFilterControls,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="shell sticky top-0 z-40 pt-3 md:pt-4">
      <div className="glass-bar rim flex h-14 items-center gap-3 pl-5 pr-2.5 xl:gap-6 xl:pl-7">
        <h1 className="chrome-text text-lg leading-none">CineGrid</h1>

        <div className="hidden min-w-0 flex-1 justify-center xl:flex">{navbarFilterControls}</div>

        <div className="ml-auto flex items-center gap-2 xl:ml-0">
          {onAdd && (
            <button type="button" onClick={onAdd} className="btn btn-chrome" aria-label="Log a title">
              <Plus size={16} />
              <span className="hidden sm:inline">Log a title</span>
            </button>
          )}
          <div className="hidden xl:block">
            <AuthButton user={user} onAuthChange={onAuthChange} />
          </div>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button type="button" className="btn relative xl:hidden">
                <SlidersHorizontal size={15} />
                Filters
                {hasActiveFilters && (
                  <span className="size-2 rounded-full bg-white">
                    <span className="sr-only">active</span>
                  </span>
                )}
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              aria-describedby={undefined}
              className="w-[320px] max-w-[88vw] gap-6 overflow-y-auto border-border-default bg-[linear-gradient(180deg,#1c222b,#0b0e12_120px)] p-6"
            >
              <SheetTitle className="text-base font-semibold text-text-primary">Filters</SheetTitle>
              {filterControls}
              <div className="mt-auto border-t border-border-subtle pt-6">
                <AuthButton user={user} onAuthChange={onAuthChange} />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
});

export default Header;
