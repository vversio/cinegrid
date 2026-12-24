'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface DialogProps {
  label: string;
  onClose: () => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  className?: string;
  children: React.ReactNode;
}

/** Native modal: the browser handles focus, Escape and stacking. Mount it to open it. */
export default function Dialog({ label, onClose, onKeyDown, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={cn('dialog', className)}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button type="button" className="btn dialog-close" onClick={onClose}>
        Close
      </button>
      {children}
    </dialog>
  );
}
