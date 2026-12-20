import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { DiscoverEvent } from '@/lib/discover';
import { dayKey, formatDay, formatMonth, formatTime, formatWeekday, localizedPath } from '@/lib/site';
import { CoverImage } from './CoverImage';

const MAX_PER_DAY = 4;

/** Next 7 days, one row block per day: big date on the left, events on the right. */
export function WeekCalendar({ events, now }: { events: DiscoverEvent[]; now: number }) {
  const locale = useLocale();
  const t = useTranslations('Home');

  const today = dayKey(new Date(now));
  const tomorrow = dayKey(new Date(now + 24 * 3600_000));
  const horizon = now + 7 * 24 * 3600_000;

  const groups = new Map<string, DiscoverEvent[]>();
  [...events]
    .filter((event) => new Date(event.startsAt).getTime() <= horizon)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .forEach((event) => {
      const key = dayKey(event.startsAt);
      const list = groups.get(key) || [];
      list.push(event);
      groups.set(key, list);
    });

  const days = [...groups.entries()].slice(0, 6);
  if (days.length === 0) return null;

  return (
    <div>
      {days.map(([key, list]) => {
        const sample = list[0].startsAt;
        const relative = key === today ? t('today') : key === tomorrow ? t('tomorrow') : null;
        const top = [...list]
          .sort((a, b) => b.checkins - a.checkins)
          .slice(0, MAX_PER_DAY)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

        return (
          <section
            key={key}
            className="grid gap-y-3 border-b border-white/[0.14] py-6 first:pt-0 sm:grid-cols-[9rem_1fr]"
          >
            <h3 className="flex items-baseline gap-2 sm:flex-col sm:items-start sm:gap-0 sm:border-r sm:border-white/[0.14] sm:pr-4">
              <span className="text-[34px] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-white sm:text-[46px]">
                {formatDay(sample, locale)}
              </span>
              <span className="text-[16px] font-semibold capitalize text-white sm:mt-2">{formatMonth(sample, locale)}</span>
              <span className="text-[16px] font-medium capitalize text-[#FF3332] sm:mt-0.5">
                {relative || formatWeekday(sample, locale)}
              </span>
            </h3>
            <ul className="min-w-0 sm:pl-8">
              {top.map((event) => (
                <li key={event.id} className="border-b border-white/[0.08] last:border-0">
                  <Link
                    href={localizedPath(locale, `/event/${event.id}`)}
                    className="group grid grid-cols-[2.75rem_2.75rem_minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[3.25rem_3rem_minmax(0,1fr)_auto] sm:gap-4"
                  >
                    <time dateTime={event.startsAt} className="text-[12px] tabular-nums text-white/60 sm:text-[13px]">
                      {formatTime(event.startsAt, locale)}
                    </time>
                    <span className="relative aspect-square overflow-hidden rounded-lg bg-white/5">
                      <CoverImage src={event.cover} alt="" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-white transition-colors group-hover:text-[#FF3332]">
                        {event.title}
                      </span>
                      {event.venueName && (
                        <span className="block truncate text-[11px] uppercase tracking-[0.08em] text-white/45">
                          {event.venueName}
                        </span>
                      )}
                    </span>
                    <span className="min-w-6 text-right text-[13px] tabular-nums text-white/70">
                      {event.checkins > 0 ? event.checkins : ''}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
