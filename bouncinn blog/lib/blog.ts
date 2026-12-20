// Server-side only. Published blog posts for the public site, read with the anon key.
// Row level security returns published posts only (see scripts/blog-schema.sql).

const REVALIDATE_SECONDS = 300;
export const BLOG_CACHE_TAG = 'blog';

export type BlogFaq = { q: string; a: string };
export type BlogSource = { title: string; url: string };

export type BlogPost = {
  id: string;
  locale: string;
  slug: string;
  status: 'draft' | 'published';
  category: string;
  title: string;
  excerpt: string | null;
  short_answer: string | null;
  body: string;
  faq: BlogFaq[];
  sources: BlogSource[];
  cover_url: string | null;
  cover_alt: string | null;
  meta_title: string | null;
  meta_description: string | null;
  geo_questions: string[];
  featured: boolean;
  reading_minutes: number | null;
  author_name: string;
  published_at: string | null;
  updated_at: string;
};

export type BlogCardPost = Pick<
  BlogPost,
  'id' | 'locale' | 'slug' | 'category' | 'title' | 'excerpt' | 'cover_url' | 'cover_alt' | 'featured' | 'reading_minutes' | 'published_at' | 'body'
>;

/** Categories shown as tabs on /blog. Keys are stored in blog_posts.category. */
export const BLOG_CATEGORIES = ['rehber', 'karsilastirma', 'bu-hafta', 'guvenli-tanisma', 'business', 'english'] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

const CATEGORY_LABELS: Record<string, Record<string, string>> = {
  rehber: { tr: 'Rehber', en: 'Guide', de: 'Ratgeber' },
  karsilastirma: { tr: 'Karşılaştırma', en: 'Comparison', de: 'Vergleich' },
  'bu-hafta': { tr: 'Bu hafta', en: 'This week', de: 'Diese Woche' },
  'guvenli-tanisma': { tr: 'Güvenli tanışma', en: 'Meeting safely', de: 'Sicher treffen' },
  business: { tr: 'Mekân ve organizatörler', en: 'Venues and promoters', de: 'Clubs und Veranstalter' },
  english: { tr: 'English', en: 'English', de: 'English' },
};

export function categoryLabel(category: string, locale: string) {
  return CATEGORY_LABELS[category]?.[locale] || CATEGORY_LABELS[category]?.tr || category;
}

/** Words per minute for the reading-time estimate when the post has none set. */
export function readingMinutes(post: Pick<BlogPost, 'reading_minutes' | 'body'>) {
  if (post.reading_minutes && post.reading_minutes > 0) return post.reading_minutes;
  const words = post.body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

async function rest<T>(path: string): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: REVALIDATE_SECONDS, tags: [BLOG_CACHE_TAG] },
    });
    if (!response.ok) {
      console.error('[blog] request failed', response.status, await response.text());
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error('[blog] request error', error);
    return null;
  }
}

const CARD_FIELDS = 'id,locale,slug,category,title,excerpt,cover_url,cover_alt,featured,reading_minutes,published_at,body';

export async function getBlogPosts(locale: string): Promise<BlogCardPost[]> {
  const rows = await rest<BlogCardPost[]>(
    `blog_posts?locale=eq.${encodeURIComponent(locale)}&select=${CARD_FIELDS}&order=published_at.desc&limit=200`,
  );
  return rows || [];
}

export async function getBlogPost(locale: string, slug: string): Promise<BlogPost | null> {
  if (!/^[a-z0-9-]{1,160}$/.test(slug)) return null;
  const rows = await rest<BlogPost[]>(
    `blog_posts?locale=eq.${encodeURIComponent(locale)}&slug=eq.${slug}&select=*&limit=1`,
  );
  const post = rows?.[0];
  if (!post) return null;
  return { ...post, faq: Array.isArray(post.faq) ? post.faq : [], sources: Array.isArray(post.sources) ? post.sources : [] };
}

/** Every published post in every language, for the sitemap. */
export async function getAllBlogSlugs(): Promise<Array<{ locale: string; slug: string; updated_at: string }>> {
  const rows = await rest<Array<{ locale: string; slug: string; updated_at: string }>>(
    'blog_posts?select=locale,slug,updated_at&order=published_at.desc&limit=1000',
  );
  return rows || [];
}
