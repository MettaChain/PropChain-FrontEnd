'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Responsive `sizes` for a card image in the 1/2/3-column property grid. */
export const PROPERTY_CARD_IMAGE_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

export interface PropertyCardMediaProps {
  /** Image URL. Missing or failing images fall back to a same-size placeholder. */
  src?: string | null;
  /** Accessible name; also used by the placeholder. */
  alt: string;
  /**
   * Classes for the media box. They must give it a size (e.g. `h-56 w-full`)
   * or pass `aspectRatio`; the image fills that box, so it never shifts layout.
   */
  className?: string;
  /** CSS aspect ratio such as `4 / 3`, used when the box has no fixed height. */
  aspectRatio?: string;
  /** Forwarded to `next/image`. Defaults to {@link PROPERTY_CARD_IMAGE_SIZES}. */
  sizes?: string;
  /** Load eagerly, for above-the-fold cards. */
  priority?: boolean;
  /** Extra classes for the `<img>` (e.g. hover zoom). */
  imageClassName?: string;
  /** Overlays (badges, buttons) rendered on top of the image. */
  children?: React.ReactNode;
}

/**
 * Fixed-size media box for property cards (issue #1616).
 *
 * The box reserves its space before the image arrives, so cards don't jump
 * when images load (Cumulative Layout Shift). While loading it shows a
 * skeleton; if the URL is missing or fails it shows a placeholder of the same
 * size instead of a broken image or a collapsed card.
 */
export function PropertyCardMedia({
  src,
  alt,
  className,
  aspectRatio,
  sizes = PROPERTY_CARD_IMAGE_SIZES,
  priority = false,
  imageClassName,
  children,
}: PropertyCardMediaProps) {
  const imageSrc = typeof src === 'string' && src.trim() ? src : null;
  // Status is tied to the URL it was reported for, so a new URL starts in
  // `loading` without an effect racing the image's own load event.
  const [result, setResult] = useState<{ src: string | null; status: 'loaded' | 'error' } | null>(null);
  const status = result && result.src === imageSrc ? result.status : 'loading';
  const setStatus = (next: 'loaded' | 'error') => setResult({ src: imageSrc, status: next });

  const showPlaceholder = !imageSrc || status === 'error';

  return (
    <div
      data-testid="property-card-media"
      data-status={showPlaceholder ? 'placeholder' : status}
      className={cn('relative overflow-hidden bg-gray-200 dark:bg-gray-700', className)}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      {!showPlaceholder && status === 'loading' && (
        <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-gray-200 dark:bg-gray-700" />
      )}

      {showPlaceholder ? (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 flex items-center justify-center text-gray-400 dark:text-gray-500"
        >
          <Building2 className="h-12 w-12" aria-hidden="true" />
        </div>
      ) : (
        <Image
          src={imageSrc}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={cn('object-cover', imageClassName)}
        />
      )}

      {children}
    </div>
  );
}

export default PropertyCardMedia;
