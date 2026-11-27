import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Ticket } from 'lucide-react';
import type { DiscoverEvent } from '@/lib/discover';
import { formatDay, formatMonthShort, formatTime, localizedPath } from '@/lib/site';
import { cn } from '@/lib/utils';
import { AvatarStack } from './AvatarStack';
import { BounceInPill } from './BounceInPill';
import { CoverImage } from './CoverImage';

/** Blurred faces + "88 going", the app's social proof line. */
export function GoingLine({ count, photos, className }: { count: number; photos: string[]; className?: string }) {
  const t = useTranslations('Home');
  if (count <= 0) {
    return <span className={cn('text-[13px] text-white/40', className)}>{t('be_first')}</span>;
  }
  return (
    <span className={cn('flex min-w-0 items-center gap-2', className)}>
      <AvatarStack photos={photos} max={3} size="sm" ringClassName="ring-[#111]" />
      <span className="truncate text-[13px] text-white/60">
        <span className="font-semibold tabular-nums text-white">{count}</span> {t('going')}
      </span>
    </span>
  );
}

export function EventCard({ event, className }: { event: DiscoverEvent; className?: string }) {
  const locale = useLocale();
  const t = useTranslations('Home');

  return (
    <Link
      href={localizedPath(locale, '/download')}
      className={cn(
        'group flex flex-col overflow-hidden rounded-[24px] bg-[#111] ring-1 ring-white/[0.07] transition duration-300 hover:ring-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3332]',
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#1a1a1a]">
        <CoverImage src={event.cover} alt={event.title} className="transition duration-700 group-hover:scale-[1.03]" />

        {event.isGuestOpen && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#8E2DE2] to-[#4A00E0] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            <Ticket className="size-3" aria-hidden />
            {t('guestlist_open')}
          </span>
        )}

        <div className="absolute right-3 top-3 flex min-w-[44px] flex-col items-center rounded-xl border border-white/15 bg-black/60 px-2 py-1.5 text-white backdrop-blur-md">
          <span className="font-mono text-[9px] font-medium leading-none tracking-[0.12em]">{formatMonthShort(event.startsAt, locale)}</span>
          <span className="mt-1 text-[17px] font-extrabold leading-none tabular-nums">{formatDay(event.startsAt, locale)}</span>
        </div>

        {event.tags.length > 0 && (
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
            {event.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-white/15 bg-black/55 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/90 backdrop-blur-md"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3.5">
        <h3 className="line-clamp-2 text-[16px] font-bold leading-snug tracking-[-0.01em] text-white">{event.title}</h3>
        <p className="mt-1.5 truncate font-mono text-[11px] uppercase tracking-[0.08em] text-white/45">
          {[event.venueName, formatTime(event.startsAt, locale)].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <GoingLine count={event.checkins} photos={event.goers} />
          <BounceInPill label={t('bounce_in')} size="sm" />
        </div>
      </div>
    </Link>
  );
}
