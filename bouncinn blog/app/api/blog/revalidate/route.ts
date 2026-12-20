import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { BLOG_CACHE_TAG } from '@/lib/blog';

/**
 * Called by the admin editor after a post is saved, published or deleted, so the
 * public blog shows the change right away instead of after the 5-minute cache.
 * Only a signed-in superuser (users.role = 'su') may call it.
 */
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !key || !token) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!userRes.ok) return NextResponse.json({ ok: false }, { status: 401 });
    const user = (await userRes.json()) as { id?: string };
    if (!user.id) return NextResponse.json({ ok: false }, { status: 401 });

    const roleRes = await fetch(`${url}/rest/v1/users?id=eq.${user.id}&select=role`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const rows = roleRes.ok ? ((await roleRes.json()) as Array<{ role?: string }>) : [];
    if (rows[0]?.role !== 'su') return NextResponse.json({ ok: false }, { status: 403 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  revalidateTag(BLOG_CACHE_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
