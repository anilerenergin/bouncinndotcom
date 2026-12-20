import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { DiscoverVenue } from '@/lib/discover';
import { localizedPath } from '@/lib/site';
import { cn } from '@/lib/utils';
import { AvatarStack } from './AvatarStack';
import { CoverImage } from './CoverImage';

const VENUE_TYPES = ['nightclub', 'bar', 'hall', 'beach_club', 'restaurant'];

function shortAddress(address: string | null) {
  if (!address) return null;
  // Addresses are long Turkish postal strings; the district is usually the
  // segment before the city ("… 34435 Beyoğlu/İstanbul").
  const match = address.match(/([A-Za-zÇĞİÖŞÜçğıöşü]+)\s*\/\s*(İstanbul|Istanbul)/i);
  if (match) return match[1];
  return address.split(',')[0].trim();
}

export function VenueCard({ venue, className }: { venue: DiscoverVenue; className?: string }) {
  const locale = useLocale();
  const t = useTranslations('Home');
  const typeKey = VENUE_TYPES.includes(venue.venueType || '') ? venue.venueType : 'other';
  const meta = [t(`venue_type_${typeKey}`), shortAddress(venue.address)].filter(Boolean).join(' · ');

  return (
    <Link
      href={localizedPath(locale, `/venue/${venue.id}`)}
      className={cn(
        'group relative block aspect-[4/5] overflow-hidden rounded-[24px] bg-[#111] ring-1 ring-white/[0.07] transition duration-300 hover:ring-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3332] sm:aspect-[4/3]',
        className,
      )}
    >
      <CoverImage src={venue.cover} alt={venue.name} className="transition duration-700 group-hover:scale-[1.03]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/90" />

      {venue.upcomingCount > 0 && (
        <span className="absolute right-3 top-3 rounded-md border border-white/15 bg-black/55 px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-white/90 backdrop-blur-md">
          {t('upcoming_events', { count: venue.upcomingCount })}
        </span>
      )}

      <div className="absolute inset-x-0 bottom-0 p-4">
        <p className="truncate text-[10px] uppercase tracking-[0.12em] text-white/55">{meta}</p>
        <h3 className="mt-1 truncate text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-white">{venue.name}</h3>
        {venue.checkins > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <AvatarStack seed={venue.id} count={venue.checkins} max={4} size="sm" ringClassName="ring-black" />
            <span className="text-[13px] text-white/70">
              <span className="font-semibold tabular-nums text-white">{venue.checkins}</span> {t('checkins')}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
