import { redirect } from 'next/navigation';
import { localizedPath } from '@/lib/site';

// The app explainer now lives on the home page.
export default async function AppPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`${localizedPath(locale, '/')}#how-it-works`);
}
