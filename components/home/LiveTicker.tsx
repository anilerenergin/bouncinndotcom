import { useLocale, useTranslations } from 'next-intl';
import type { DiscoverEvent } from '@/lib/discover';
import { formatDay, formatMonthShort } from '@/lib/site';

/** Departure-board style strip of the most bounced-in events. */
export function LiveTicker({ events }: { events: DiscoverEvent[] }) {
  const locale = useLocale();
  const t = useTranslations('Home');
  const items = events.filter((event) => event.checkins > 0).slice(0, 10);
  if (items.length < 3) return null;

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((event) => (
        <li key={event.id} className="flex items-center gap-3 whitespace-nowrap px-6">
          <span className="text-[14px] font-semibold text-white">{event.title}</span>
          <span className="text-[12px] font-medium uppercase tracking-[0.02em] text-white/45">
            {[event.venueName, `${formatDay(event.startsAt, locale)} ${formatMonthShort(event.startsAt, locale)}`]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <span className="text-[12px] font-semibold uppercase tracking-[0.02em] text-[#FF3332]">
            {event.checkins} {t('going')}
          </span>
          <span className="ml-3 text-white/15">／</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative overflow-hidden border-b border-white/[0.08] py-3.5">
      <div className="flex w-max motion-safe:animate-[marquee_60s_linear_infinite] hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#090909] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#090909] to-transparent" />
    </div>
  );
}
