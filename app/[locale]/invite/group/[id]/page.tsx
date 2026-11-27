import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Users } from 'lucide-react';
import { StoreBadges } from '@/components/site/StoreBadges';

// Universal-link fallback (apple-app-site-association lists /invite/group/*):
// shown when the app isn't installed, so it points people to the stores.

type Props = {
  params: Promise<{ id: string; locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations('Site');
  const title = t('invite_title');
  const description = t('invite_desc');

  return {
    title,
    description,
    robots: { index: false },
    openGraph: {
      title,
      description,
      url: `https://www.bouncinn.com/invite/group/${id}`,
      siteName: 'Bouncinn',
      images: [{ url: 'https://www.bouncinn.com/images/promotionimage.png', alt: 'Bouncinn' }],
    },
  };
}

export default async function InvitePage() {
  const t = await getTranslations('Site');

  return (
    <main className="font-inter relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#0a0a0a] px-4 py-12 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-10rem] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#FF3332]/30 blur-[110px]"
      />
      <div className="relative w-full max-w-sm rounded-[32px] bg-[#161618] p-7 text-center ring-1 ring-white/10 sm:p-9">
        <div className="mx-auto flex size-20 items-center justify-center rounded-[24px] bg-[#FF3332] shadow-[0_20px_60px_-10px_rgba(255,51,50,0.6)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon.png" alt="Bouncinn" className="size-11" />
        </div>
        <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
          <Users className="size-3.5" aria-hidden />
          {t('invite_badge')}
        </p>
        <h1 className="mt-4 text-[28px] font-black leading-tight tracking-tight">{t('invite_title')}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/60">{t('invite_desc')}</p>
        <StoreBadges className="mt-7 justify-center" size="sm" />
      </div>
    </main>
  );
}
