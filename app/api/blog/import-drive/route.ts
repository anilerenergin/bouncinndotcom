import { NextResponse } from 'next/server';
import { downloadDriveFile, listDriveDrafts, newTranslationGroup, parseDraft } from '@/lib/blog-import';

/**
 * Brings the blog agent's drafts from the "bouncinn blog" Drive folder into the
 * admin panel as drafts (TR + EN, linked as translations). Nothing is published:
 * a person adds the images, checks the post and presses Publish.
 *
 * GET  – Vercel Cron, with `Authorization: Bearer <CRON_SECRET>`; writes with the service role key.
 * POST – the "Import from Drive" button, with a signed-in superuser's access token; writes as that user.
 *
 * Each Drive file is imported once (blog_posts.source_drive_id), so running it again is safe.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Auth = { apikey: string; bearer: string };

async function adminAuth(request: Request): Promise<Auth | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !anon || !token) return null;
  const userRes = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!userRes.ok) return null;
  const user = (await userRes.json()) as { id?: string };
  if (!user.id) return null;
  const roleRes = await fetch(`${url}/rest/v1/users?id=eq.${user.id}&select=role`, { headers: { apikey: anon, Authorization: `Bearer ${token}` }, cache: 'no-store' });
  const rows = roleRes.ok ? ((await roleRes.json()) as Array<{ role?: string }>) : [];
  return rows[0]?.role === 'su' ? { apikey: anon, bearer: token } : null;
}

function cronAuth(request: Request): Auth | null {
  const secret = process.env.CRON_SECRET;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !service) return null;
  return request.headers.get('authorization') === `Bearer ${secret}` ? { apikey: service, bearer: service } : null;
}

async function rest<T>(auth: Auth, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: auth.apikey, Authorization: `Bearer ${auth.bearer}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${await response.text()}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

async function runImport(auth: Auth) {
  const folderId = process.env.BLOG_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error('BLOG_DRIVE_FOLDER_ID is not set');

  const { token, files } = await listDriveDrafts(folderId);
  const done = await rest<Array<{ source_drive_id: string }>>(auth, 'blog_posts?select=source_drive_id&source_drive_id=not.is.null');
  const doneIds = new Set(done.map((r) => r.source_drive_id));

  const imported: Array<{ file: string; titles: string[] }> = [];
  const skipped: Array<{ file: string; reason: string }> = [];

  for (const file of files) {
    if (doneIds.has(file.id)) continue;
    try {
      const draft = parseDraft(await downloadDriveFile(token, file.id));
      if (!draft) { skipped.push({ file: file.name, reason: 'Türkçe başlık ya da metin bulunamadı' }); continue; }

      // A Turkish post with this address is already in the panel (entered by hand): leave the file alone.
      const tr = draft.posts[0];
      const existing = await rest<Array<{ id: string }>>(auth, `blog_posts?select=id&locale=eq.tr&slug=eq.${encodeURIComponent(tr.slug)}`);
      if (existing.length) { skipped.push({ file: file.name, reason: 'panelde aynı adresli yazı zaten var' }); continue; }

      // Keep slugs unique per language: add -2, -3 … if the address is taken.
      const rows = [];
      const group = newTranslationGroup();
      for (const post of draft.posts) {
        const taken = await rest<Array<{ slug: string }>>(auth, `blog_posts?select=slug&locale=eq.${post.locale}&slug=like.${encodeURIComponent(post.slug)}*`);
        const takenSet = new Set(taken.map((r) => r.slug));
        let slug = post.slug;
        for (let n = 2; takenSet.has(slug); n += 1) slug = `${post.slug}-${n}`;
        rows.push({
          ...post,
          slug,
          status: 'draft',
          category: draft.category,
          geo_questions: draft.geoQuestions,
          translation_group: group,
          source_drive_id: file.id,
          import_notes: draft.notes,
        });
      }
      await rest(auth, 'blog_posts', { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'return=minimal' } });
      imported.push({ file: file.name, titles: rows.map((r) => `${r.locale.toUpperCase()}: ${r.title}`) });
    } catch (error) {
      skipped.push({ file: file.name, reason: error instanceof Error ? error.message : 'Bilinmeyen hata' });
    }
  }
  return { imported, skipped };
}

async function handle(auth: Auth | null) {
  if (!auth) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await runImport(auth)) });
  } catch (error) {
    console.error('[blog import]', error);
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handle(cronAuth(request));
}

export async function POST(request: Request) {
  return handle(await adminAuth(request));
}
