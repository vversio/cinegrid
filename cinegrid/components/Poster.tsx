'use client';

import { useState } from 'react';
import Image from 'next/image';
import { posterSrc } from '@/lib/utils';

interface PosterProps {
  path: string | null;
  title: string;
  /** Rendered width, so the browser downloads no more than it needs */
  sizes: string;
  priority?: boolean;
}

/** Fills its (positioned) parent with the film's poster, or its title if there is none. */
export default function Poster({ path, title, sizes, priority = false }: PosterProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null);

  if (!path || failedPath === path) {
    return (
      <span className="no-poster" aria-hidden>
        {title}
      </span>
    );
  }
  return (
    <Image
      src={posterSrc(path)}
      alt=""
      fill
      sizes={sizes}
      priority={priority}
      draggable={false}
      className="object-cover"
      onError={() => setFailedPath(path)}
    />
  );
}
