'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A blurred bounced-in user, like the app's AvatarStack. The source is already a
 * 16px thumbnail from `blurred_user_photos`; we blur it again so it reads as a
 * soft colour field, never a face.
 */
export function BlurAvatar({ src, className }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState(!src);

  return (
    <span className={cn('relative block shrink-0 overflow-hidden rounded-full bg-[#2a2a2a]', className)}>
      {!failed && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          aria-hidden
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full scale-125 object-cover blur-[3px]"
        />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden className="absolute inset-0 m-auto h-[58%] w-[58%] text-white/35" fill="currentColor">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
        </svg>
      )}
    </span>
  );
}

export function AvatarStack({
  photos,
  max = 3,
  size = 'md',
  ringClassName = 'ring-[#141414]',
}: {
  photos: string[];
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  ringClassName?: string;
}) {
  if (photos.length === 0) return null;
  const dims = size === 'sm' ? 'size-5' : size === 'lg' ? 'size-9' : 'size-7';
  const overlap = size === 'sm' ? '-space-x-1.5' : size === 'lg' ? '-space-x-3' : '-space-x-2.5';

  return (
    <span className={cn('flex', overlap)} aria-hidden>
      {photos.slice(0, max).map((photo) => (
        <BlurAvatar key={photo} src={photo} className={cn(dims, 'ring-2', ringClassName)} />
      ))}
    </span>
  );
}
