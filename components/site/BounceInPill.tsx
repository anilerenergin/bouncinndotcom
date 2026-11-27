import { cn } from '@/lib/utils';

/** Visual "Bounce-in" button. Rendered inside a link, so it is a span, not a nested anchor. */
export function BounceInPill({ label, className, size = 'md' }: { label: string; className?: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF3332] font-bold text-white transition-colors group-hover:bg-[#ff4847] group-active:scale-95',
        size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-9 px-3.5 text-[13px]',
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/icon.png" alt="" aria-hidden className="size-3" />
      {label}
    </span>
  );
}
