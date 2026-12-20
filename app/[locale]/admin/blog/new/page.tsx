import { Metadata } from 'next';
import BlogEditView from '@/components/admin/BlogEditView';

export const metadata: Metadata = {
  title: 'New post | Admin Dashboard',
};

type Props = { searchParams: Promise<{ from?: string | string[]; locale?: string | string[] }> };

/** /admin/blog/new, or ?from=<post id>&locale=en to start another language version of a post. */
export default async function AdminBlogNewPage({ searchParams }: Props) {
  const query = await searchParams;
  const from = Array.isArray(query.from) ? query.from[0] : query.from;
  const locale = Array.isArray(query.locale) ? query.locale[0] : query.locale;
  const fromId = from && /^[0-9a-f-]{36}$/i.test(from) ? from : undefined;
  const targetLocale = locale === 'tr' || locale === 'en' ? locale : undefined;
  return <BlogEditView key={fromId || 'new'} fromId={fromId} targetLocale={targetLocale} />;
}
