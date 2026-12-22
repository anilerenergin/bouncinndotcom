import Link from 'next/link';
import { CoverImage } from '@/components/site/CoverImage';
import { categoryLabel, readingMinutes, type BlogCardPost } from '@/lib/blog';
import { formatDayMonth, localizedPath } from '@/lib/site';
import { cn } from '@/lib/utils';

export function blogPath(locale: string, slug?: string) {
  return localizedPath(locale, slug ? `/blog/${slug}` : '/blog');
}

function Meta({ post, locale, minLabel }: { post: BlogCardPost; locale: string; minLabel: (n: number) => string }) {
  return (
    <div className="mt-auto flex items-center gap-2.5 pt-4 text-[12px] text-white/50">
      {post.published_at && <time dateTime={post.published_at}>{formatDayMonth(post.published_at, locale)}</time>}
      <span className="size-[3px] rounded-full bg-white/30" aria-hidden />
      <span>{minLabel(readingMinutes(post))}</span>
    </div>
  );
}

export function BlogCard({ post, locale, minLabel }: { post: BlogCardPost; locale: string; minLabel: (n: number) => string }) {
  return (
    <Link
      href={blogPath(post.locale, post.slug)}
      className="group flex flex-col overflow-hidden rounded-[24px] bg-[#111] ring-1 ring-white/[0.07] transition duration-300 hover:ring-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3332]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#1a1a1a]">
        <CoverImage src={post.cover_url} alt={post.cover_alt || ''} className="transition duration-700 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-md border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-white/90 backdrop-blur-md">
          {categoryLabel(post.category, locale)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-[18px] pb-5">
        <h3 className="text-[19px] font-bold leading-[1.25] tracking-[-0.02em] text-white">{post.title}</h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-white/55">{post.excerpt}</p>}
        <Meta post={post} locale={locale} minLabel={minLabel} />
      </div>
    </Link>
  );
}

export function FeaturedBlogCard({
  post,
  locale,
  kicker,
  minLabel,
}: {
  post: BlogCardPost;
  locale: string;
  kicker: string;
  minLabel: (n: number) => string;
}) {
  return (
    <Link
      href={blogPath(post.locale, post.slug)}
      className="group grid overflow-hidden rounded-[28px] bg-[#101010] ring-1 ring-white/[0.08] transition duration-300 hover:ring-white/20 md:grid-cols-[1.25fr_1fr]"
    >
      <div className="relative min-h-[260px] overflow-hidden bg-[#141414] md:min-h-[440px]">
        <CoverImage src={post.cover_url} alt={post.cover_alt || ''} className="transition duration-700 group-hover:scale-[1.02]" />
      </div>
      <div className="flex flex-col p-7 md:p-12">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">
          {kicker} · {categoryLabel(post.category, locale)}
        </span>
        <h2 className="mt-4 text-[30px] font-extrabold leading-[1.06] tracking-[-0.04em] text-white md:text-[44px]">{post.title}</h2>
        {post.excerpt && <p className="mt-4 text-[17px] leading-relaxed text-white/55">{post.excerpt}</p>}
        <div className={cn('flex items-center gap-2.5 pt-6 text-[13px] text-white/50', 'mt-auto')}>
          <span className="flex items-center gap-2 font-semibold text-white/75">
            <span className="flex size-[22px] items-center justify-center rounded-[7px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-3" />
            </span>
            Bouncinn
          </span>
          {post.published_at && (
            <>
              <span className="size-[3px] rounded-full bg-white/30" aria-hidden />
              <time dateTime={post.published_at}>{formatDayMonth(post.published_at, locale)}</time>
            </>
          )}
          <span className="size-[3px] rounded-full bg-white/30" aria-hidden />
          <span>{minLabel(readingMinutes(post))}</span>
        </div>
      </div>
    </Link>
  );
}
