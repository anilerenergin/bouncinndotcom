import { cn } from '@/lib/utils';

/** FNV-1a: turns a seed into a stable number, so server and client render the same colours. */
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

/**
 * Decorative stand-in for a person: a soft gradient in colours picked from the
 * seed. Never shows or requests a real user photo.
 */
export function ColorAvatar({ seed, className }: { seed: string; className?: string }) {
  const h = hash(seed);
  const hue = h % 360;
  const hue2 = (hue + 50 + ((h >>> 9) % 90)) % 360;
  const angle = (h >>> 16) % 360;

  return (
    <span
      aria-hidden
      className={cn('block shrink-0 rounded-full', className)}
      style={{ backgroundImage: `linear-gradient(${angle}deg, hsl(${hue} 80% 62%), hsl(${hue2} 75% 42%))` }}
    />
  );
}

export function AvatarStack({
  seed,
  count,
  max = 3,
  size = 'md',
  ringClassName = 'ring-[#141414]',
}: {
  /** Any stable string (e.g. the event id); decides the colours. */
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
        <ColorAvatar key={index} seed={`${seed}:${index}`} className={cn(dims, 'ring-2', ringClassName)} />
      ))}
    </span>
  );
}
