import { localizedPath } from '@/lib/site';

export const SITE_URL = 'https://www.bouncinn.com';
export const LOCALES = ['tr', 'en', 'de'] as const;

/** Absolute URL of a route in a locale (en has no prefix). */
export function absoluteUrl(locale: string, path: string) {
  const local = localizedPath(locale, path);
  return local === '/' ? `${SITE_URL}/` : `${SITE_URL}${local}`;
}

/** canonical + hreflang for a route, for Next's `alternates` metadata. */
export function alternatesFor(locale: string, path: string) {
  return {
    canonical: absoluteUrl(locale, path),
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(l, path)])),
      'x-default': absoluteUrl('en', path),
    },
  };
}

export const OG_LOCALE: Record<string, string> = { tr: 'tr_TR', en: 'en_GB', de: 'de_DE' };

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export function organizationJsonLd(description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'Bouncinn',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/images/icon.png`,
    description,
    email: 'hello@bouncinn.com',
    sameAs: [
      'https://www.instagram.com/bouncinnapp',
      'https://www.linkedin.com/company/bouncinn',
      'https://apps.apple.com/tr/app/bouncinn/id6759291367',
      'https://play.google.com/store/apps/details?id=com.bouncinn.app',
    ],
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'customer support', email: 'support@bouncinn.com', availableLanguage: ['Turkish', 'English'] },
      { '@type': 'ContactPoint', contactType: 'sales', email: 'partnership@bouncinn.com', availableLanguage: ['Turkish', 'English'] },
    ],
  };
}

export type FaqItem = { q: string; a: string };

export function faqJsonLd(id: string, locale: string, items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': id,
    inLanguage: locale,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

/** Serialises JSON-LD for a <script> tag without letting "</script>" break out. */
export function jsonLdHtml(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}
