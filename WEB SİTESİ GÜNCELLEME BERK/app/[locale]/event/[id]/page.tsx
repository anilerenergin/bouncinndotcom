import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicEventPage } from '@/components/public-details/PublicDetailPage';
import { getPublicLinkDetail } from '@/lib/public-link-detail';
import { absoluteUrl, jsonLdHtml } from '@/lib/seo';

type Props = {
  params: Promise<{ id: string; locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPublicLinkDetail('event', id).catch(() => null);

  if (!detail || detail.type !== 'event') {
    return { title: 'Event | Bouncinn' };
  }

  return {
    title: `${detail.item.title} | Bouncinn`,
    description: detail.item.venue?.name || 'Bouncinn event',
    openGraph: {
      title: detail.item.title,
      description: detail.item.venue?.name || 'Bouncinn event',
      images: detail.item.cover_photo ? [detail.item.cover_photo] : undefined,
    },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { id, locale } = await params;
  const detail = await getPublicLinkDetail('event', id).catch(() => null);

  if (!detail || detail.type !== 'event') notFound();

  const event = detail.item;
  const url = absoluteUrl(locale, `/event/${event.id}`);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.starts_at,
    ...(event.ends_at ? { endDate: event.ends_at } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.venue?.name || event.address || 'İstanbul',
      address: {
        '@type': 'PostalAddress',
        ...(event.venue?.address || event.address ? { streetAddress: event.venue?.address || event.address } : {}),
        addressLocality: 'İstanbul',
        addressCountry: 'TR',
      },
      ...(event.venue ? { url: absoluteUrl(locale, `/venue/${event.venue.id}`) } : {}),
    },
    ...(event.cover_photo ? { image: event.cover_photo } : {}),
    description: event.about || 'Bouncinn’de bu geceye kimlerin gittiğini gör, eşleş, birlikte git.',
    ...(event.company ? { organizer: { '@type': 'Organization', name: event.company.company_name } } : {}),
    // Bouncinn does not sell tickets: the offer points to the event's own ticketing page.
    ...(event.ticket_url ? { offers: { '@type': 'Offer', url: event.ticket_url } } : {}),
    url,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <PublicEventPage event={event} />
    </>
  );
}
