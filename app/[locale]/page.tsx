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
import { getDiscoverData } from '@/lib/discover';
import { localizedPath } from '@/lib/site';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [{ events, venues, generatedAt }, t, tSite] = await Promise.all([
    getDiscoverData(locale),
    getTranslations('Home'),
    getTranslations('Site'),
  ]);

  const download = localizedPath(locale, '/download');
  const weekAhead = generatedAt + 7 * 24 * 3600_000;
  const thisWeek = events.filter((event) => new Date(event.startsAt).getTime() <= weekAhead);
  const weeklyCheckins = thisWeek.reduce((sum, event) => sum + event.checkins, 0);
  const heroGoers = Array.from(new Set(events.flatMap((event) => event.goers))).slice(0, 4);

  return (
    <SiteShell>
      <HomeHero weeklyCheckins={weeklyCheckins} goers={heroGoers} now={generatedAt} />
      <LiveTicker events={events} />

      {events.length > 0 && (
        <Section id="popular-events">
          <SectionHeader
            index="01"
            kicker={t('city')}
            title={t('popular_events')}
            subtitle={t('popular_events_sub')}
            actionHref={download}
            actionLabel={t('see_all')}
          />
          <PopularEvents events={events} />
        </Section>
      )}

      {venues.length > 0 && (
        <Section id="popular-venues">
          <SectionHeader
            index="02"
            kicker={t('city')}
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
          <SectionHeader index="03" kicker={t('city')} title={t('this_week')} subtitle={t('this_week_sub')} actionHref={download} actionLabel={t('see_all')} />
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
