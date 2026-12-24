// Server-side only. Writes the blog agent's posts into Supabase as drafts.
// Used by the agent's connector (app/api/mcp/[token]/route.ts). Never publishes.
import { randomUUID } from 'node:crypto';
import { BLOG_CATEGORIES, type BlogFaq, type BlogSource } from '@/lib/blog';

export type AgentPostInput = {
  title: string;
  slug: string;
  meta_title?: string;
  meta_description?: string;
  excerpt?: string;
  short_answer?: string;
  body: string;
  faq?: BlogFaq[];
  sources?: BlogSource[];
  cover_alt?: string;
};

export type AgentDraftInput = {
  category?: string;
  geo_questions?: string[];
  notes?: string;
  tr: AgentPostInput;
  en?: AgentPostInput;
};

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('The site is missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  return { url, key };
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const { url, key } = service();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

function trim(value: unknown, max?: number) {
  if (typeof value !== 'string') return null;
  const out = value.trim();
  if (!out) return null;
  return max ? out.slice(0, max) : out;
}

function check(post: AgentPostInput | undefined, locale: 'tr' | 'en') {
  if (!post || typeof post !== 'object') throw new Error(`${locale}: post is missing`);
  if (!trim(post.title)) throw new Error(`${locale}: title is required`);
  if (!trim(post.body)) throw new Error(`${locale}: body is required`);
  if (!SLUG.test(post.slug || '')) throw new Error(`${locale}: slug must be lowercase letters, digits and single hyphens (got "${post.slug}")`);
}

async function freeSlug(locale: string, slug: string) {
  const taken = await rest<Array<{ slug: string }>>(`blog_posts?select=slug&locale=eq.${locale}&slug=like.${encodeURIComponent(slug)}*`);
  const set = new Set(taken.map((r) => r.slug));
  let out = slug;
  for (let n = 2; set.has(out); n += 1) out = `${slug}-${n}`;
  return out;
}

/** Saves the Turkish post and, if given, its English version as linked drafts. */
export async function createAgentDraft(input: AgentDraftInput) {
  check(input.tr, 'tr');
  if (input.en) check(input.en, 'en');
  const category = (BLOG_CATEGORIES as readonly string[]).includes(input.category || '') ? input.category! : 'rehber';
  const geo = (input.geo_questions || []).map((q) => String(q).trim().toUpperCase()).filter((q) => /^[A-Z]\d+$/.test(q));
  const group = randomUUID();

  const rows = [];
  for (const [locale, post] of [['tr', input.tr], ['en', input.en]] as const) {
    if (!post) continue;
    rows.push({
      locale,
      slug: await freeSlug(locale, post.slug),
      status: 'draft',
      category,
      title: trim(post.title, 200),
      excerpt: trim(post.excerpt, 600),
      short_answer: trim(post.short_answer, 1200),
      body: post.body.trim(),
      faq: (post.faq || []).filter((f) => trim(f?.q) && trim(f?.a)).map((f) => ({ q: f.q.trim(), a: f.a.trim() })).slice(0, 10),
      sources: (post.sources || []).filter((s) => trim(s?.url)?.startsWith('http')).map((s) => ({ title: trim(s.title) || s.url, url: s.url.trim() })).slice(0, 20),
      cover_alt: trim(post.cover_alt, 200),
      meta_title: trim(post.meta_title, 70),
      meta_description: trim(post.meta_description, 170),
      geo_questions: geo,
      translation_group: group,
      import_notes: trim(input.notes, 5000),
      author_name: 'Bouncinn Ekibi',
    });
  }
  const saved = await rest<Array<{ id: string; locale: string; slug: string; title: string }>>('blog_posts?select=id,locale,slug,title', {
    method: 'POST',
    body: JSON.stringify(rows),
    headers: { Prefer: 'return=representation' },
  });
  const site = 'https://www.bouncinn.com';
  return saved.map((r) => ({ ...r, status: 'draft', admin_url: `${site}/tr/admin/blog/${r.id}` }));
}

/** Recent posts (drafts too), so the agent does not write the same topic twice. */
export async function listAgentPosts(limit = 100) {
  return rest<Array<{ locale: string; slug: string; title: string; status: string; category: string; updated_at: string }>>(
    `blog_posts?select=locale,slug,title,status,category,updated_at&order=updated_at.desc&limit=${Math.min(Math.max(limit, 1), 300)}`,
  );
}
