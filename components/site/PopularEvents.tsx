'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, Flame, Sparkles } from 'lucide-react';
import type { DiscoverEvent } from '@/lib/discover';
import { dayKey, weekdayIndex } from '@/lib/site';
import { cn } from '@/lib/utils';
import { EventCard } from './EventCard';

type Filter = 'popular' | 'today' | 'weekend' | 'week';

const FILTERS: Array<{ id: Filter; icon: typeof Flame; label: string }> = [
  { id: 'popular', icon: Flame, label: 'chip_popular' },
  { id: 'today', icon: Clock, label: 'chip_today' },
  { id: 'weekend', icon: Sparkles, label: 'chip_weekend' },
  { id: 'week', icon: CalendarDays, label: 'chip_week' },
];

const VISIBLE = 8;

function applyFilter(events: DiscoverEvent[], filter: Filter) {
  if (filter === 'popular') return events;

  const now = new Date();
  const today = dayKey(now);
  const weekEnd = now.getTime() + 7 * 24 * 3600_000;

  return events.filter((event) => {
    const start = new Date(event.startsAt);
    if (filter === 'today') return dayKey(start) === today || (start.getTime() <= now.getTime());
    if (start.getTime() > weekEnd) return false;
    if (filter === 'week') return true;
    // weekend: Friday–Sunday within the next 7 days
    return [5, 6, 0].includes(weekdayIndex(start));
  });
}

export function PopularEvents({ events }: { events: DiscoverEvent[] }) {
  const t = useTranslations('Home');
  const [filter, setFilter] = useState<Filter>('popular');
  const visible = useMemo(() => applyFilter(events, filter).slice(0, VISIBLE), [events, filter]);

  return (
    <div>
      <div
        role="tablist"
        aria-label={t('popular_events')}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {FILTERS.map(({ id, icon: Icon, label }) => {
          const active = id === filter;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(id)}
              className={cn(
                'flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition active:scale-95',
                active
                  ? 'border-white bg-white text-black'
                  : 'border-white/[0.12] text-white/70 hover:border-white/30 hover:text-white',
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {t(label)}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 border-y border-white/[0.08] py-12 text-center font-mono text-[12px] uppercase tracking-[0.12em] text-white/40">
          {t('no_events')}
        </p>
      ) : (
        <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {visible.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              className="w-[80vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none"
            />
          ))}
        </div>
      )}
    </div>
  );
}
