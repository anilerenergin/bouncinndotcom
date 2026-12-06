import { getTranslations } from 'next-intl/server';
import { SiteShell } from '@/components/SiteShell';
import { AppFeatures } from '@/components/home/AppFeatures';
import { HomeClosing } from '@/components/home/HomeClosing';
import { HomeHero } from '@/components/home/HomeHero';
import { LiveTicker } from '@/components/home/LiveTicker';
import { PopularEvents } from '@/components/site/PopularEvents';
import { MobileStickyCta, Section, SectionHeader } from '@/components/site/Section';
import { VenueCard } from '@/components/site/VenueCard';
import { WeekCalendar } from '@/components/site/WeekCalendar';
import { CitySelector } from '@/components/home/CitySelector';
import { DEFAULT_CITY_ID, getAvailableCities, getDiscoverData } from '@/lib/discover';
import { localizedPath } from '@/lib/site';

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ city?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const cities = await getAvailableCities(locale);
  const requested = Number(Array.isArray(query.city) ? query.city[0] : query.city);
  const city =
    cities.find((c) => c.id === requested) || cities.find((c) => c.id === DEFAULT_CITY_ID) || cities[0];
  const [{ events, venues, generatedAt }, t, tSite] = await Promise.all([
    getDiscoverData(locale, city),
    getTranslations('Home'),
    getTranslations('Site'),
  ]);

  const download = localizedPath(locale, '/download');
  const weekAhead = generatedAt + 7 * 24 * 3600_000;
  const thisWeek = events.filter((event) => new Date(event.startsAt).getTime() <= weekAhead);
  const weeklyCheckins = thisWeek.reduce((sum, event) => sum + event.checkins, 0);
  const heroGoers = Array.from(new Set(events.flatMap((event) => event.goers))).slice(0, 4);

  // LiveTicker renders nothing with fewer than 3 bounced-in events; tighten the gap under the city selector then.
  const tickerVisible = events.filter((event) => event.checkins > 0).length >= 3;
  const firstSectionClass = tickerVisible ? undefined : 'pt-4 md:pt-6';

  return (
    <SiteShell>
      <HomeHero weeklyCheckins={weeklyCheckins} goers={heroGoers} />
      <CitySelector cities={cities} activeId={city.id} label={t('choose_city')} />
      <LiveTicker events={events} />

      {events.length === 0 && venues.length === 0 && (
        <Section id="popular-events" className={firstSectionClass}>
          <p className="border-y border-white/[0.08] py-12 text-center text-[12px] uppercase tracking-[0.12em] text-white/40">
            {t('no_events')}
          </p>
        </Section>
      )}

      {events.length > 0 && (
        <Section id="popular-events" className={firstSectionClass}>
          <SectionHeader
            index="01"
            kicker={city.name}
            title={t('popular_events')}
            subtitle={t('popular_events_sub')}
            actionHref={download}
            actionLabel={t('see_all')}
          />
          <PopularEvents events={events} />
        </Section>
      )}

      {venues.length > 0 && (
        <Section id="popular-venues" className={events.length === 0 ? firstSectionClass : undefined}>
          <SectionHeader
            index="02"
            kicker={city.name}
            title={t('popular_venues')}
            subtitle={t('popular_venues_sub')}
            actionHref={download}
            actionLabel={t('see_all')}
          />
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
            {venues.slice(0, 6).map((venue) => (
              <VenueCard
                key={venue.id}
                venue={venue}
                className="w-[78vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none"
              />
            ))}
          </div>
        </Section>
      )}

      {thisWeek.length > 0 && (
        <Section id="this-week">
          <SectionHeader index="03" kicker={city.name} title={t('this_week')} subtitle={t('this_week_sub')} actionHref={download} actionLabel={t('see_all')} />
          <WeekCalendar events={events} now={generatedAt} />
        </Section>
      )}

      <AppFeatures />
      <HomeClosing />

      <MobileStickyCta
        href={download}
        title={tSite('app_banner_title')}
        subtitle={tSite('app_banner_sub')}
        cta={tSite('download_short')}
      />
    </SiteShell>
  );
}
