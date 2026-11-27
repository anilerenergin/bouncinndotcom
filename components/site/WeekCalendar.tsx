import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { DiscoverEvent } from '@/lib/discover';
import { dayKey, formatDayMonth, formatTime, formatWeekday, localizedPath } from '@/lib/site';
import { AvatarStack } from './AvatarStack';
import { CoverImage } from './CoverImage';

const MAX_PER_DAY = 4;

/** Resident Advisor–style listing of the next 7 days, grouped by day. */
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
    <div className="grid gap-x-12 md:grid-cols-2">
      {days.map(([key, list]) => {
        const sample = list[0].startsAt;
        const relative = key === today ? t('today') : key === tomorrow ? t('tomorrow') : null;
        const top = [...list]
          .sort((a, b) => b.checkins - a.checkins)
          .slice(0, MAX_PER_DAY)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

        return (
          <section key={key} className="py-5">
            <h3 className="flex items-baseline justify-between gap-3 border-b border-white/[0.08] pb-3">
              <span className="text-[20px] font-extrabold capitalize tracking-[-0.02em] text-white">
                {relative || formatWeekday(sample, locale)}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/40">{formatDayMonth(sample, locale)}</span>
            </h3>
            <ul>
              {top.map((event) => (
                <li key={event.id} className="border-b border-white/[0.05] last:border-0">
                  <Link
                    href={localizedPath(locale, '/download')}
                    className="group grid grid-cols-[2.75rem_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[3.25rem_1fr_auto]"
                  >
                    <span className="font-mono text-[12px] tabular-nums text-white/50">{formatTime(event.startsAt, locale)}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-white/5">
                        <CoverImage src={event.cover} alt="" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold text-white transition-colors group-hover:text-[#FF3332]">
                          {event.title}
                        </span>
                        {event.venueName && (
                          <span className="block truncate font-mono text-[10px] uppercase tracking-[0.1em] text-white/40">
                            {event.venueName}
                          </span>
                        )}
                      </span>
                    </span>
                    {event.checkins > 0 ? (
                      <span className="flex items-center gap-1.5">
                        <span className="hidden sm:block">
                          <AvatarStack photos={event.goers} max={2} size="sm" ringClassName="ring-[#090909]" />
                        </span>
                        <span className="font-mono text-[12px] tabular-nums text-white/70">{event.checkins}</span>
                      </span>
                    ) : (
                      <span />
                    )}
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
