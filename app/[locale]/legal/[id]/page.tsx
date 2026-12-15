import { notFound } from 'next/navigation';
import LegalView from '@/components/legal/LegalView';
import { LEGAL_TABS } from '@/components/legal/legal-tabs';

type Props = {
  params: Promise<{ id: string; locale: string }>;
};

// No generateStaticParams here: next-intl reads the locale from request headers,
// which throws (500 in production only) when the page is statically generated.
export default async function LegalDocumentPage({ params }: Props) {
  const { id } = await params;
  const index = /^\d+$/.test(id) ? Number(id) - 1 : -1;
  const tab = LEGAL_TABS[index];

  if (!tab) {
    notFound();
  }

  return <LegalView initialTab={tab} linkTabs />;
}
