import type { MetadataRoute } from 'next';
import { getAllBlogSlugs } from '@/lib/blog';
import { localizedPath } from '@/lib/site';

const SITE = 'https://www.bouncinn.com';
const LOCALES = ['tr', 'en', 'de'] as const;
const PAGES = ['/', '/business', '/blog', '/download', '/contact', '/legal'];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PAGES.map((page) => ({
    url: `${SITE}${localizedPath('en', page) === '/' ? '' : localizedPath('en', page)}`,
    changeFrequency: page === '/blog' || page === '/' ? 'daily' : 'monthly',
    priority: page === '/' ? 1 : 0.7,
    alternates: {
      languages: Object.fromEntries(
        LOCALES.map((locale) => [locale, `${SITE}${localizedPath(locale, page) === '/' ? '' : localizedPath(locale, page)}`]),
      ),
    },
  }));

  const all = await getAllBlogSlugs();
  const postUrl = (post: { locale: string; slug: string }) => `${SITE}${localizedPath(post.locale, `/blog/${post.slug}`)}`;
  const posts = all.map((post) => {
    const versions = all.filter((p) => p.translation_group && p.translation_group === post.translation_group);
    return {
      url: postUrl(post),
      lastModified: new Date(post.updated_at),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
      ...(versions.length > 1 ? { alternates: { languages: Object.fromEntries(versions.map((v) => [v.locale, postUrl(v)])) } } : {}),
    };
  });

  return [...pages, ...posts];
}
