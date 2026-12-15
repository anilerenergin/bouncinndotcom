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

const SKIN = ['#f3cfb3', '#e8b792', '#d69e76', '#b97e58', '#8f5b3c', '#6a4029'];
const HAIR = ['#17110f', '#2b1a12', '#4a2c1a', '#7a4a26', '#b98a4e', '#8e3b22'];
const TOP = ['#14141a', '#e9e6e1', '#7c1f2b', '#24385e', '#3d4a3a', '#5a3d6e', '#b5483a'];
// [light, dark] backdrops: club light, daylight, sunset, interior…
const BACKDROP = [
  ['#c2407a', '#2a1140'],
  ['#4f7fd1', '#141d3d'],
  ['#e59a5c', '#6b2d2a'],
  ['#a9bccb', '#5b6b78'],
  ['#8d6bd6', '#1d1433'],
  ['#c9b79c', '#6f5b45'],
  ['#5fa58f', '#16332f'],
  ['#d9564a', '#2b0f14'],
];

/**
 * Decorative stand-in for a person: a drawn portrait (backdrop, hair, face,
 * shoulders) blurred until it reads like an out-of-focus profile photo.
 * Generated from the seed; never shows or requests a real user photo.
 */
export function ColorAvatar({ seed, className }: { seed: string; className?: string }) {
  const pick = <T,>(list: readonly T[], part: string) => list[hash(`${seed}/${part}`) % list.length];
  const range = (part: string, min: number, max: number) => min + (hash(`${seed}/${part}`) % (max - min + 1));

  const id = `av${hash(seed).toString(36)}`;
  const [light, dark] = pick(BACKDROP, 'backdrop');
  const skin = pick(SKIN, 'skin');
  const hair = pick(HAIR, 'hair');
  const longHair = range('style', 0, 1) === 1;
  const cx = range('x', 46, 54);
  const cy = range('y', 42, 47);

  return (
    <span aria-hidden className={cn('block shrink-0 overflow-hidden rounded-full', className)}>
      <svg viewBox="0 0 100 100" className="block h-full w-full">
        <defs>
          <radialGradient id={`${id}b`} cx={`${range('light', 10, 90)}%`} cy="15%" r="95%">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
          <filter id={`${id}f`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4.6" />
          </filter>
        </defs>
        <rect width="100" height="100" fill={`url(#${id}b)`} />
        <g filter={`url(#${id}f)`} transform={`rotate(${range('tilt', -7, 7)} 50 60)`}>
          {longHair && <path d={`M${cx - 25} ${cy} q0 -32 25 -32 t25 32 l4 42 h-58 z`} fill={hair} />}
          <path d={`M${cx - 42} 112 q2 -36 32 -38 h20 q30 2 32 38 z`} fill={pick(TOP, 'top')} />
          <path d={`M${cx - 9} ${cy + 14} h18 v18 q-9 9 -18 0 z`} fill={skin} />
          <path d={`M${cx - 9} ${cy + 16} h18 v7 q-9 7 -18 0 z`} fill="#000" opacity="0.22" />
          <ellipse cx={cx} cy={cy} rx="18" ry="23" fill={skin} />
          <ellipse cx={cx + 9} cy={cy + 4} rx="9" ry="18" fill="#000" opacity="0.14" />
          <path d={`M${cx - 20} ${cy - 2} q-3 -27 20 -28 q23 1 20 28 q-5 -14 -18 -15 q-15 0 -22 15 z`} fill={hair} />
          <g fill="#1a0f0c">
            <ellipse cx={cx - 7.5} cy={cy} rx="4" ry="2.6" opacity="0.75" />
            <ellipse cx={cx + 7.5} cy={cy} rx="4" ry="2.6" opacity="0.75" />
          </g>
          <ellipse cx={cx} cy={cy + 12} rx="6" ry="2.4" fill="#8c2f2f" opacity="0.7" />
        </g>
      </svg>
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
