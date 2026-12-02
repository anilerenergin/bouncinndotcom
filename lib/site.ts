export const PARTNERSHIP_EMAIL = 'partnership@bouncinn.com';
export const APP_STORE_URL = 'https://apps.apple.com/us/app/bouncinn/id6759291367';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.bouncinn.app&hl=tr';
export const TIME_ZONE = 'Europe/Istanbul';

export function localizedPath(locale: string, path: string) {
  if (locale === 'en') return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

export function routeFromPathname(pathname: string) {
  return pathname.replace(/^\/(en|tr|de)(?=\/|$)/, '') || '/';
}

export function pathForLocale(pathname: string, locale: string) {
  const route = routeFromPathname(pathname);
  return route === '/' ? `/${locale}` : `/${locale}${route}`;
}

function intlLocale(locale: string) {
  if (locale === 'tr') return 'tr-TR';
  if (locale === 'de') return 'de-DE';
  return 'en-GB';
}

function parts(value: string | Date, locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: TIME_ZONE, ...options }).format(
    typeof value === 'string' ? new Date(value) : value,
  );
}

export function formatDay(value: string, locale: string) {
  return parts(value, locale, { day: 'numeric' });
}

export function formatMonthShort(value: string, locale: string) {
  return parts(value, locale, { month: 'short' }).replace('.', '').toLocaleUpperCase(intlLocale(locale));
}

export function formatMonth(value: string, locale: string) {
  return parts(value, locale, { month: 'long' });
}

export function formatTime(value: string, locale: string) {
  return parts(value, locale, { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatWeekday(value: string, locale: string) {
  return parts(value, locale, { weekday: 'long' });
}

export function formatDayMonth(value: string, locale: string) {
  return parts(value, locale, { day: 'numeric', month: 'long' });
}

/** YYYY-MM-DD in Istanbul time, for grouping and comparing calendar days. */
export function dayKey(value: string | Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(typeof value === 'string' ? new Date(value) : value);
}

/** 0 = Sunday … 6 = Saturday, in Istanbul time. */
export function weekdayIndex(value: string | Date) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, weekday: 'short' }).format(
    typeof value === 'string' ? new Date(value) : value,
  );
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name);
}

export function formatCount(value: number, locale: string) {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}
