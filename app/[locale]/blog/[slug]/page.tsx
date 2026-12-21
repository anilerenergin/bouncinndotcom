import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { SiteShell } from '@/components/SiteShell';
import { BlogCard, blogPath } from '@/components/blog/BlogCard';
import { BlogToc } from '@/components/blog/BlogToc';
import { Markdown, tocFromMarkdown } from '@/components/blog/Markdown';
import { HomeClosing } from '@/components/home/HomeClosing';
import { CoverImage } from '@/components/site/CoverImage';
import { Section, SectionHeader } from '@/components/site/Section';
import { categoryLabel, findBlogTranslation, getBlogPost, getBlogPosts, getBlogTranslations, readingMinutes } from '@/lib/blog';
import { formatDayMonth, localizedPath } from '@/lib/site';

const SITE = 'https://www.bouncinn.com';

/** Label of the link to another language's version, written in that language. */
const READ_IN: Record<string, string> = { tr: 'Türkçe oku', en: 'Read in English', de: 'Auf Deutsch lesen' };

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getBlogPost(locale, slug);
  if (!post) return { title: 'Blog | Bouncinn' };

  const url = `${SITE}${blogPath(locale, slug)}`;
  const versions = await getBlogTranslations(post.translation_group);
  const languages = Object.fromEntries(versions.map((v) => [v.locale, `${SITE}${blogPath(v.locale, v.slug)}`]));
  const title = post.meta_title || `${post.title} | Bouncinn`;
  const description = post.meta_description || post.excerpt || undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, ...(versions.length > 1 ? { languages } : {}) },
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description,
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at,
      images: post.cover_url ? [{ url: post.cover_url, alt: post.cover_alt || post.title }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: post.title, description, images: post.cover_url ? [post.cover_url] : undefined },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { locale, slug } = await params;
  const [post, all, t, tSite] = await Promise.all([
    getBlogPost(locale, slug),
    getBlogPosts(locale),
    getTranslations({ locale, namespace: 'Blog' }),
    getTranslations({ locale, namespace: 'Site' }),
  ]);
  if (!post) {
    // The header's language switch keeps the slug: send it to this language's version, or to the blog.
    const other = await findBlogTranslation(locale, slug);
    redirect(other ? blogPath(locale, other.slug) : blogPath(locale));
  }
  const otherVersions = (await getBlogTranslations(post.translation_group)).filter((v) => v.locale !== locale);

  const url = `${SITE}${blogPath(locale, slug)}`;
  const toc = tocFromMarkdown(post.body);
  const tocItems = [
    ...(post.short_answer ? [{ id: 'kisa-cevap', text: t('short_answer') }] : []),
    ...toc,
    ...(post.faq.length ? [{ id: 'sss', text: t('faq') }] : []),
  ];
  const minutes = readingMinutes(post);
  const related = [
    ...all.filter((p) => p.id !== post.id && p.category === post.category),
    ...all.filter((p) => p.id !== post.id && p.category !== post.category),
  ].slice(0, 3);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#post`,
      headline: post.title,
      description: post.meta_description || post.excerpt || undefined,
      inLanguage: locale,
      datePublished: post.published_at,
      dateModified: post.updated_at,
      image: post.cover_url || undefined,
      author: { '@type': 'Organization', name: post.author_name, url: `${SITE}${localizedPath(locale, '/')}` },
      publisher: {
        '@type': 'Organization',
        '@id': `${SITE}/#organization`,
        name: 'Bouncinn',
        logo: { '@type': 'ImageObject', url: `${SITE}/images/icon.png` },
      },
      mainEntityOfPage: url,
      isPartOf: { '@id': `${SITE}${blogPath(locale)}#blog` },
      articleSection: categoryLabel(post.category, locale),
      wordCount: post.body.trim().split(/\s+/).filter(Boolean).length,
    },
    ...(post.faq.length
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: post.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          },
        ]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Bouncinn', item: `${SITE}${localizedPath(locale, '/')}` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}${blogPath(locale)}` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {/* Header */}
      <div className="mx-auto max-w-[58rem] px-4 pb-10 pt-8 md:px-8 md:pt-16">
        <nav aria-label="Breadcrumb" className="text-[12px] text-white/45">
          <Link href={localizedPath(locale, '/')} className="hover:text-white">
            {t('breadcrumb_home')}
          </Link>
          <span className="mx-1.5 opacity-40">/</span>
          <Link href={blogPath(locale)} className="hover:text-white">
            Blog
          </Link>
          <span className="mx-1.5 opacity-40">/</span>
          {categoryLabel(post.category, locale)}
        </nav>
        <span className="mt-6 inline-block rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] uppercase tracking-[0.1em]">
          {categoryLabel(post.category, locale)}
        </span>
        <h1 className="mt-4 text-[38px] font-extrabold leading-[0.98] tracking-[-0.045em] text-white md:text-[64px]">{post.title}</h1>
        {post.excerpt && <p className="mt-5 max-w-[40rem] text-[17px] leading-relaxed text-white/60 md:text-[20px]">{post.excerpt}</p>}
        <div className="mt-7 flex flex-wrap items-center gap-2.5 text-[14px] text-white/50">
          <span className="flex items-center gap-2 font-semibold text-white">
            <span className="flex size-[26px] items-center justify-center rounded-[8px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-3.5" />
            </span>
            {post.author_name}
          </span>
          {post.published_at && (
            <>
              <span className="size-[3px] rounded-full bg-white/30" aria-hidden />
              <time dateTime={post.published_at}>{formatDayMonth(post.published_at, locale)}</time>
            </>
          )}
          <span className="size-[3px] rounded-full bg-white/30" aria-hidden />
          <span>{t('read_min', { n: minutes })}</span>
          {otherVersions.map((v) => (
            <Link
              key={v.locale}
              href={`/${v.locale}/blog/${v.slug}`}
              hrefLang={v.locale}
              lang={v.locale}
              className="ml-1 rounded-full border border-white/15 px-3 py-1 text-[12px] font-semibold text-white/80 transition hover:border-white/40 hover:text-white"
            >
              {READ_IN[v.locale] || v.locale.toUpperCase()} →
            </Link>
          ))}
        </div>
      </div>

      {post.cover_url && (
        <div className="mx-auto w-full max-w-7xl px-4 md:px-8">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[20px] bg-[#141414] ring-1 ring-white/[0.08] md:rounded-[28px]">
            <CoverImage src={post.cover_url} alt={post.cover_alt || post.title} />
          </div>
        </div>
      )}

      {/* Body */}
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pb-6 pt-10 md:px-8 md:pt-14 lg:grid-cols-[200px_minmax(0,680px)_1fr] lg:gap-14">
        <BlogToc items={tocItems} title={t('in_this_post')} copyLabel={t('copy_link')} copiedLabel={t('copied')} />

        <article id="blog-article" className="min-w-0 text-[17px] leading-[1.75] text-white/[0.78] md:text-[18px]">
          {post.short_answer && (
            <div
              id="kisa-cevap"
              className="scroll-mt-28 rounded-[20px] bg-gradient-to-b from-[#FF3332]/10 to-[#FF3332]/[0.02] p-5 ring-1 ring-[#FF3332]/35 md:p-6"
            >
              <small className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF3332]">{t('short_answer')}</small>
              <p className="mt-2 text-[17px] text-white md:text-[18px]">{post.short_answer}</p>
            </div>
          )}

          <Markdown source={post.body} />

          {post.faq.length > 0 && (
            <section id="sss" className="mt-16 scroll-mt-28 border-t border-white/[0.08] pt-7">
              <h2 className="text-[26px] font-extrabold tracking-[-0.035em] text-white md:text-[32px]">{t('faq')}</h2>
              <div className="mt-5 flex flex-col gap-2">
                {post.faq.map((item, index) => (
                  <details key={index} open={index === 0} className="group rounded-[20px] bg-[#111] ring-1 ring-white/[0.07] open:ring-white/20">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[16px] font-bold leading-snug text-white [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70 transition group-open:rotate-45 group-open:border-[#FF3332] group-open:bg-[#FF3332] group-open:text-white">
                        +
                      </span>
                    </summary>
                    <p className="px-5 pb-5 text-[15px] leading-relaxed text-white/60">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {post.sources.length > 0 && (
            <section className="mt-12 border-t border-white/[0.08] pt-5 text-[14px] text-white/50">
              <b className="mb-2 block text-[11px] uppercase tracking-[0.12em]">{t('sources')}</b>
              <ul className="flex flex-col gap-1.5">
                {post.sources.map((s, i) => (
                  <li key={i}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-white/20 underline-offset-2 hover:text-white">
                      {s.title || s.url}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-10 flex items-center gap-4 rounded-[20px] bg-[#111] p-5 ring-1 ring-white/[0.07]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-6" />
            </span>
            <div>
              <b className="block text-[16px] text-white">{post.author_name}</b>
              <p className="mt-0.5 text-[14px] leading-snug text-white/55">{t('author_bio')}</p>
            </div>
          </div>
          <p className="mt-4 text-[13px] text-white/40">
            {t('updated')}: <time dateTime={post.updated_at}>{formatDayMonth(post.updated_at, locale)}</time>
          </p>
        </article>

        <aside className="sticky top-24 hidden self-start xl:block">
          <div className="rounded-[24px] bg-[#111] p-5 ring-1 ring-white/[0.07]">
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-[22px]" />
            </span>
            <b className="mt-3.5 block text-[18px] font-extrabold leading-tight tracking-[-0.02em] text-white">{t('app_card_title')}</b>
            <p className="mt-2 text-[13px] leading-relaxed text-white/55">{t('app_card_sub')}</p>
            <Link
              href={localizedPath(locale, '/download')}
              className="mt-4 flex h-10 items-center justify-center rounded-full bg-[#FF3332] text-[13px] font-extrabold text-white transition hover:bg-[#ff4a49]"
            >
              {tSite('download')}
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <Section>
          <SectionHeader kicker="Blog" title={t('related')} actionHref={blogPath(locale)} actionLabel={t('all_posts')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <BlogCard key={p.id} post={p} locale={locale} minLabel={(n) => t('min_short', { n })} />
            ))}
          </div>
        </Section>
      )}

      <HomeClosing />
    </SiteShell>
  );
}
