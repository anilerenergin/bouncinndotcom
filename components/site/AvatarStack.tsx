import { cn } from '@/lib/utils';

/** FNV-1a: turns a seed into a stable number, so server and client render the same photos. */
function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}

const PHOTO_COUNT = 20;
// All coprime with PHOTO_COUNT, so one stack never repeats a photo.
const STEPS = [1, 3, 7, 9, 11, 13, 17, 19];

/** Photo number (0-based) for a position in a stack. */
function photoIndex(seed: string, index: number) {
  const step = STEPS[hash(`${seed}/step`) % STEPS.length];
  return (hash(seed) + index * step) % PHOTO_COUNT;
}

/**
 * Decorative stand-in for a person: one of 20 stock portraits (Unsplash
 * License) in /public/images/avatars. The blur is baked into the files, so the
 * sharp faces are never served. Never shows or requests a real user's photo.
 */
export function PhotoAvatar({ seed, index = 0, className }: { seed: string; index?: number; className?: string }) {
  const file = String(photoIndex(seed, index) + 1).padStart(2, '0');

  return (
    <span aria-hidden className={cn('block shrink-0 overflow-hidden rounded-full bg-[#2a2a2a]', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/images/avatars/avatar-${file}.jpg`}
        alt=""
        width={96}
        height={96}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export function AvatarStack({
  seed,
  count,
  max = 3,
  size = 'md',
  ringClassName = 'ring-[#141414]',
}: {
  /** Any stable string (e.g. the event id); decides the photos. */
  seed: string;
  /** How many people there are; at most `max` circles are drawn. */
  count: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  ringClassName?: string;
}) {
  const shown = Math.min(count, max);
  if (shown <= 0) return null;
  const dims = size === 'sm' ? 'size-5' : size === 'lg' ? 'size-9' : 'size-7';
  const overlap = size === 'sm' ? '-space-x-1.5' : size === 'lg' ? '-space-x-3' : '-space-x-2.5';

  return (
    <span className={cn('flex', overlap)} aria-hidden>
      {Array.from({ length: shown }, (_, index) => (
        <PhotoAvatar key={index} seed={seed} index={index} className={cn(dims, 'ring-2', ringClassName)} />
      ))}
    </span>
  );
}
