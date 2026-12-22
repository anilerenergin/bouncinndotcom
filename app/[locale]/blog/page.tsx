import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SiteShell } from '@/components/SiteShell';
import { BlogCard, FeaturedBlogCard, blogPath } from '@/components/blog/BlogCard';
import { HomeClosing } from '@/components/home/HomeClosing';
import { Mono, Section, SectionHeader } from '@/components/site/Section';
import { BLOG_CATEGORIES, categoryLabel, getBlogPosts } from '@/lib/blog';
import { cn } from '@/lib/utils';

const SITE = 'https://www.bouncinn.com';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kategori?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Blog' });
  const url = `${SITE}${blogPath(locale)}`;
  return {
    title: { absolute: t('meta_title') },
    description: t('meta_description'),
    alternates: {
      canonical: url,
      languages: { tr: `${SITE}/tr/blog`, en: `${SITE}/blog`, de: `${SITE}/de/blog`, 'x-default': `${SITE}/blog` },
    },
    openGraph: { title: t('meta_title'), description: t('meta_description'), url, type: 'website' },
  };
}

export default async function BlogIndexPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const [posts, t] = await Promise.all([getBlogPosts(locale), getTranslations({ locale, namespace: 'Blog' })]);
  const minLabel = (n: number) => t('min_short', { n });

  const requested = Array.isArray(query.kategori) ? query.kategori[0] : query.kategori;
  const active = BLOG_CATEGORIES.find((c) => c === requested) || null;
  const counts = new Map<string, number>();
  posts.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
  const categories = BLOG_CATEGORIES.filter((c) => counts.get(c));

  const featured = !active ? posts.find((p) => p.featured) || posts[0] : undefined;
  const list = posts.filter((p) => (active ? p.category === active : p.id !== featured?.id));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${SITE}${blogPath(locale)}#blog`,
    name: 'Bouncinn Blog',
    description: t('meta_description'),
    url: `${SITE}${blogPath(locale)}`,
    inLanguage: locale,
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Bouncinn',
      logo: { '@type': 'ImageObject', url: `${SITE}/images/icon.png` },
    },
    blogPost: posts.slice(0, 30).map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${SITE}${blogPath(p.locale, p.slug)}`,
      datePublished: p.published_at,
      image: p.cover_url || undefined,
      author: { '@type': 'Organization', name: 'Bouncinn' },
    })),
  };

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className="border-b border-white/[0.08]">
        <div className="mx-auto grid w-full max-w-7xl items-end gap-8 px-4 pb-12 pt-8 md:grid-cols-[1.2fr_0.8fr] md:gap-12 md:px-8 md:pb-14 md:pt-20">
          <div>
            <Mono>{t('kicker')}</Mono>
            <h1 className="mt-5 max-w-[13ch] text-[46px] font-extrabold leading-[1.04] tracking-[-0.05em] text-white sm:text-[68px] lg:text-[92px]">
              {t('title')}
            </h1>
          </div>
          <p className="max-w-[26rem] text-[17px] leading-relaxed text-white/60 md:text-[19px]">{t('lead')}</p>
        </div>
      </section>

      {categories.length > 1 && (
        <div className="sticky top-[calc(7.5rem+env(safe-area-inset-top))] z-30 border-b border-white/[0.08] bg-[#090909]/90 backdrop-blur-xl md:top-16">
          <nav aria-label={t('posts')} className="mx-auto flex w-full max-w-7xl gap-1.5 overflow-x-auto px-4 py-4 [scrollbar-width:none] md:px-8 [&::-webkit-scrollbar]:hidden">
            {[null, ...categories].map((category) => {
              const on = category === active;
              return (
                <Link
                  key={category ?? 'all'}
                  href={category ? `${blogPath(locale)}?kategori=${category}` : blogPath(locale)}
                  aria-current={on ? 'page' : undefined}
                  scroll={false}
                  className={cn(
                    'shrink-0 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-colors',
                    on ? 'border-white bg-white text-black' : 'border-white/10 text-white/65 hover:border-white/25 hover:text-white',
                  )}
                >
                  {category ? categoryLabel(category, locale) : t('all')}
                  <span className="ml-1 font-semibold opacity-50">{category ? counts.get(category) : posts.length}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {featured && (
        <Section className="pb-0 md:pb-0">
          <FeaturedBlogCard post={featured} locale={locale} kicker={t('featured')} minLabel={minLabel} />
        </Section>
      )}

      <Section>
        <SectionHeader
          index="01"
          kicker={t('posts')}
          title={active ? categoryLabel(active, locale) : t('latest')}
          subtitle={active ? undefined : t('latest_sub')}
        />
        {list.length === 0 ? (
          <p className="border-y border-white/[0.08] py-12 text-center text-[12px] uppercase tracking-[0.12em] text-white/40">{t('empty')}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((post) => (
              <BlogCard key={post.id} post={post} locale={locale} minLabel={minLabel} />
            ))}
          </div>
        )}
      </Section>

      <HomeClosing />
    </SiteShell>
  );
}
