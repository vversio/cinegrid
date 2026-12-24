'use client';

import * as React from 'react';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExpandingSelectProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}

export default function ExpandingSelect({
  label,
  value,
  onValueChange,
  options,
  className,
}: ExpandingSelectProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Close only this menu, not a sheet it may be inside
      event.stopPropagation();
      setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape, true);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={cn('relative', className)}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn('field flex items-center gap-1.5 px-3.5', open && 'border-border-hover')}
      >
        <span className="text-text-muted">{label}</span>
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDownIcon
          className={cn('ml-auto size-3.5 shrink-0 text-text-secondary transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="group"
          aria-label={label}
          className="glass-pop animate-in fade-in slide-in-from-top-1 absolute left-0 top-full z-50 mt-2 max-h-[min(360px,60vh)] w-full min-w-44 overflow-y-auto border border-border-default p-1.5 duration-150"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={value === option.value}
              onClick={() => {
                onValueChange(option.value);
                setOpen(false);
              }}
              className={cn(
                'flex min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-white/10',
                value === option.value ? 'text-text-primary' : 'text-text-secondary'
              )}
            >
              <span className="flex-1">{option.label}</span>
              {value === option.value && <CheckIcon className="size-3.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
