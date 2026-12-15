import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';

const intlMiddleware = createMiddleware({
  locales: ['en', 'tr', 'de'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeDetection: true,
});

export function proxy(req: NextRequest) {
  return intlMiddleware(req);
}

export const config = {
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/api`, `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    // - … generated OG images (link-preview bots may not follow the locale redirect)
    '/((?!api|_next|_vercel|.*opengraph-image|.*\\..*).*)',
  ],
};
