import { blurredPhotoUrl, readAvatarToken } from '@/lib/avatar-token';

// Serves a blurred avatar for an opaque token, so user ids never reach the browser.
// Only ever fetches from the blurred_user_photos bucket.

const MAX_BYTES = 64 * 1024; // blurred thumbnails are ~1 KB

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const userId = readAvatarToken(token);
  if (!userId) return new Response(null, { status: 404 });

  const upstream = await fetch(blurredPhotoUrl(userId), { next: { revalidate: 86400 } }).catch(() => null);
  if (!upstream || !upstream.ok) return new Response(null, { status: 404 });

  const type = upstream.headers.get('content-type') || '';
  if (!type.startsWith('image/')) return new Response(null, { status: 404 });

  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return new Response(null, { status: 404 });

  return new Response(body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  });
}
