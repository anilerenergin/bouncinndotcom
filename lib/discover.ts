import { unstable_cache } from 'next/cache';
import { avatarToken, blurredPhotoUrl } from './avatar-token';

// Server-side only (imported from server components). Public discovery data for the marketing site. Uses the anon key only:
// events.checkin_count / venues.checkins_count are denormalized counters that
// anon can read, so no check-in rows (or user ids) ever leave the database.

const REVALIDATE_SECONDS = 300;

// ~50 km around a city's centre (same radius the app uses for cities).
const CITY_RADIUS_KM = 50;
export const DEFAULT_CITY_ID = 745044; // Istanbul

export type DiscoverCity = { id: number; name: string; lat: number; lng: number };
type Center = { lat: number; lng: number };

type LocalizedName = string | Record<string, string> | null;

type EventRow = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  cover_photo: string | null;
  checkin_count: number | null;
  is_guest_open: boolean | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  venue_id: string | null;
  venues: {
    id: string;
    name: string;
    status: string | null;
    latitude: number | null;
    longitude: number | null;
  } | null;
  event_tags: Array<{ tags: { name: LocalizedName; is_visible: boolean | null } | null }> | null;
};

type VenueRow = {
  id: string;
  name: string;
  address: string | null;
  cover_photo: string | null;
  checkins_count: number | null;
  venue_type: string | null;
  latitude: number | null;
  longitude: number | null;
  is_guest_open: boolean | null;
};

export type DiscoverEvent = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  cover: string | null;
  checkins: number;
  isGuestOpen: boolean;
  venueName: string | null;
  tags: string[];
  /** Blurred profile photos of people who bounced in (same images the app shows non-premium users). */
  goers: string[];
};

export type DiscoverVenue = {
  id: string;
  name: string;
  address: string | null;
  cover: string | null;
  checkins: number;
  venueType: string | null;
  isGuestOpen: boolean;
  upcomingCount: number;
  goers: string[];
};

function distanceKm(center: Center, lat: number, lng: number) {
  const CITY_CENTER = center;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat - CITY_CENTER.lat);
  const dLng = toRad(lng - CITY_CENTER.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(CITY_CENTER.lat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function inCity(center: Center, lat: number | null | undefined, lng: number | null | undefined) {
  if (lat == null || lng == null) return false;
  return distanceKm(center, lat, lng) <= CITY_RADIUS_KM;
}

/** Bounding box around the city, used to pre-filter rows in PostgREST. */
function bbox(center: Center) {
  const dLat = CITY_RADIUS_KM / 111;
  const dLng = CITY_RADIUS_KM / (111 * Math.cos((center.lat * Math.PI) / 180));
  const f = (n: number) => n.toFixed(4);
  return {
    latMin: f(center.lat - dLat),
    latMax: f(center.lat + dLat),
    lngMin: f(center.lng - dLng),
    lngMax: f(center.lng + dLng),
  };
}

/** Cities the app is live in: remote_configs.global.available_cities joined with public.cities. */
export async function getAvailableCities(locale: string): Promise<DiscoverCity[]> {
  const config = await rest<Array<{ available_cities: number[] | null }>>(
    'remote_configs?key=eq.global&select=available_cities:value->available_cities',
  );
  const ids = (config?.[0]?.available_cities || []).filter((id) => Number.isFinite(id));
  if (!ids.includes(DEFAULT_CITY_ID)) ids.unshift(DEFAULT_CITY_ID);

  const rows = await rest<Array<{ geonameid: number; city_local: string; city_english: string; lat: number; lng: number }>>(
    `cities?geonameid=in.(${ids.join(',')})&select=geonameid,city_local,city_english,lat,lng`,
  );
  const byId = new Map((rows || []).map((row) => [row.geonameid, row]));
  const cities = ids
    .map((id) => byId.get(id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map((row) => ({
      id: row.geonameid,
      name: (locale === 'tr' ? row.city_local : row.city_english) || row.city_english,
      lat: Number(row.lat),
      lng: Number(row.lng),
    }));
  if (cities.length === 0) return [{ id: DEFAULT_CITY_ID, name: locale === 'tr' ? 'İstanbul' : 'Istanbul', lat: 41.01384, lng: 28.94966 }];
  return cities;
}

function localizedName(name: LocalizedName, locale: string) {
  if (!name) return null;
  if (typeof name === 'string') return name;
  return name[locale] || name.en || name.tr || Object.values(name)[0] || null;
}

async function rest<T>(path: string): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: REVALIDATE_SECONDS, tags: ['discover'] },
    });
    if (!response.ok) {
      console.error('[discover] request failed', response.status, await response.text());
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error('[discover] request error', error);
    return null;
  }
}

// The checked-in-users RPCs are SECURITY DEFINER and, for anon callers, only
// return masked names and blurred photo URLs — never real photos or names.
async function fetchGoers(kind: 'event' | 'venue', id: string, limit: number): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const fn = kind === 'event' ? 'get_event_checked_in_users_v2' : 'get_venue_checked_in_users_v2';
  try {
    const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(kind === 'event' ? { p_event_id: id, p_limit: limit } : { p_venue_id: id, p_limit: limit }),
      cache: 'no-store',
    });
    if (!response.ok) return [];
    const rows = (await response.json()) as Array<{ photo_url: string | null }>;
    // Keep blurred images only (guard in case the RPC ever changes) and pull out the user id.
    const pattern = /\/storage\/v1\/object\/public\/blurred_user_photos\/([0-9a-f-]{36})\/1\.jpg$/i;
    const userIds = rows
      .map((row) => (row.photo_url || '').match(pattern)?.[1])
      .filter((userId): userId is string => Boolean(userId));
    // Users without a profile photo have no blurred file; drop them so no empty circles show.
    const exists = await Promise.all(
      userIds.map((userId) =>
        fetch(blurredPhotoUrl(userId), { method: 'HEAD', cache: 'no-store' })
          .then((head) => head.ok)
          .catch(() => false),
      ),
    );
    // The browser only ever sees /api/avatar/<encrypted token>, never a user id.
    return userIds
      .filter((_, index) => exists[index])
      .map((userId) => avatarToken(userId))
      .filter((token): token is string => Boolean(token))
      .map((token) => `/api/avatar/${token}`);
  } catch {
    return [];
  }
}

const getGoers = unstable_cache(fetchGoers, ['discover-goers-v3'], { revalidate: REVALIDATE_SECONDS, tags: ['discover'] });

// Rounded to the hour so the URL (and therefore the fetch cache key) is stable.
function hourFloorIso(offsetHours = 0) {
  const date = new Date(Date.now() + offsetHours * 3600_000);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}

async function fetchUpcomingEvents(center: Center): Promise<EventRow[]> {
  const box = bbox(center);
  const params = new URLSearchParams({
    select:
      'id,title,starts_at,ends_at,cover_photo,checkin_count,is_guest_open,address,latitude,longitude,venue_id,' +
      'venues(id,name,status,latitude,longitude),event_tags(tags(name,is_visible))',
    status: 'eq.active',
    display_until: `gt.${hourFloorIso()}`,
    starts_at: `gt.${hourFloorIso(-12)}`,
    // Events without own coordinates fall back to their venue's (checked below).
    or: `(latitude.is.null,and(latitude.gte.${box.latMin},latitude.lte.${box.latMax},longitude.gte.${box.lngMin},longitude.lte.${box.lngMax}))`,
    order: 'checkin_count.desc.nullslast,starts_at.asc',
    limit: '300',
  });

  const rows = await rest<EventRow[]>(`events?${params.toString()}`);
  if (!rows) return [];

  const now = Date.now();
  return rows.filter((row) => {
    if (row.venues && row.venues.status && row.venues.status !== 'active') return false;
    const start = new Date(row.starts_at).getTime();
    const end = row.ends_at ? new Date(row.ends_at).getTime() : start + 6 * 3600_000;
    if (end < now) return false;
    return inCity(center, row.latitude, row.longitude) || inCity(center, row.venues?.latitude, row.venues?.longitude);
  });
}

function toEvent(row: EventRow, locale: string): DiscoverEvent {
  const tags = (row.event_tags || [])
    .map((entry) => entry.tags)
    .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag && tag.is_visible !== false))
    .map((tag) => localizedName(tag.name, locale))
    .filter((name): name is string => Boolean(name));

  return {
    id: row.id,
    title: row.title.trim(),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    cover: row.cover_photo,
    checkins: Math.max(0, row.checkin_count || 0),
    isGuestOpen: Boolean(row.is_guest_open),
    venueName: row.venues?.name?.trim() || null,
    tags: Array.from(new Set(tags)).slice(0, 3),
    goers: [],
  };
}

const DEFAULT_CITY: DiscoverCity = { id: DEFAULT_CITY_ID, name: 'Istanbul', lat: 41.01384, lng: 28.94966 };

export async function getDiscoverData(locale: string, city: DiscoverCity = DEFAULT_CITY) {
  const box = bbox(city);
  const [eventRows, venueRows] = await Promise.all([
    fetchUpcomingEvents(city),
    rest<VenueRow[]>(
      `venues?${new URLSearchParams({
        select: 'id,name,address,cover_photo,checkins_count,venue_type,latitude,longitude,is_guest_open',
        status: 'eq.active',
        and: `(latitude.gte.${box.latMin},latitude.lte.${box.latMax},longitude.gte.${box.lngMin},longitude.lte.${box.lngMax})`,
        order: 'checkins_count.desc.nullslast',
        limit: '60',
      }).toString()}`,
    ),
  ]);

  const seen = new Set<string>();
  const events = eventRows
    .map((row) => toEvent(row, locale))
    .filter((event) => {
      const key = `${event.title.toLocaleLowerCase('tr')}|${event.startsAt}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const upcomingByVenue = new Map<string, number>();
  for (const row of eventRows) {
    if (row.venue_id) upcomingByVenue.set(row.venue_id, (upcomingByVenue.get(row.venue_id) || 0) + 1);
  }

  const venues: DiscoverVenue[] = (venueRows || [])
    .filter((venue) => inCity(city, venue.latitude, venue.longitude) && venue.cover_photo)
    .slice(0, 12)
    .map((venue) => ({
      id: venue.id,
      name: venue.name.trim(),
      address: venue.address,
      cover: venue.cover_photo,
      checkins: Math.max(0, venue.checkins_count || 0),
      venueType: venue.venue_type,
      isGuestOpen: Boolean(venue.is_guest_open),
      upcomingCount: upcomingByVenue.get(venue.id) || 0,
      goers: [] as string[],
    }));

  // Avatars only for what is shown above the fold of each rail.
  await Promise.all([
    ...events.slice(0, 12).map(async (event) => {
      if (event.checkins > 0) event.goers = await getGoers('event', event.id, 6);
    }),
    ...venues.slice(0, 6).map(async (venue) => {
      if (venue.checkins > 0) venue.goers = await getGoers('venue', venue.id, 8);
    }),
  ]);

  // Snapshot time, so components can compute 'today' / 'this week' purely.
  return { events, venues, generatedAt: Date.now() };
}
