import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicVenuePage } from '@/components/public-details/PublicDetailPage';
import { getPublicLinkDetail } from '@/lib/public-link-detail';
import { absoluteUrl, jsonLdHtml } from '@/lib/seo';

const PLACE_TYPES: Record<string, string> = { nightclub: 'NightClub', bar: 'BarOrPub', restaurant: 'Restaurant', hall: 'MusicVenue' };

type Props = {
  params: Promise<{ id: string; locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPublicLinkDetail('venue', id).catch(() => null);

  if (!detail || detail.type !== 'venue') {
    return { title: 'Venue | Bouncinn' };
  }

  return {
    title: `${detail.item.name} | Bouncinn`,
    description: detail.item.address || 'Bouncinn venue',
    openGraph: {
      title: detail.item.name,
      description: detail.item.address || 'Bouncinn venue',
      images: detail.item.cover_photo ? [detail.item.cover_photo] : undefined,
    },
  };
}

export default async function VenueDetailPage({ params }: Props) {
  const { id, locale } = await params;
  const detail = await getPublicLinkDetail('venue', id).catch(() => null);

  if (!detail || detail.type !== 'venue') notFound();

  const venue = detail.item;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': PLACE_TYPES[venue.venue_type || ''] || 'Place',
    name: venue.name,
    ...(venue.description ? { description: venue.description } : {}),
    ...(venue.cover_photo ? { image: venue.cover_photo } : {}),
    address: {
      '@type': 'PostalAddress',
      ...(venue.address ? { streetAddress: venue.address } : {}),
      addressLocality: 'İstanbul',
      addressCountry: 'TR',
    },
    ...(venue.latitude != null && venue.longitude != null
      ? { geo: { '@type': 'GeoCoordinates', latitude: venue.latitude, longitude: venue.longitude } }
      : {}),
    url: absoluteUrl(locale, `/venue/${venue.id}`),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <PublicVenuePage venue={venue} />
    </>
  );
}
