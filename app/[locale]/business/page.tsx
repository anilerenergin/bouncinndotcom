import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { SiteShell } from '@/components/SiteShell';
import {
  BannerVisual,
  BrowserFrame,
  CrmVisual,
  HomeBannerPhone,
  InstagramVisual,
  MatchVisual,
  PushVisual,
} from '@/components/business/BusinessVisuals';
import { CopyEmailButton, MobileCopyBar } from '@/components/site/CopyEmailButton';
import { Mono, Section } from '@/components/site/Section';
import { getDiscoverData } from '@/lib/discover';
import { PARTNERSHIP_EMAIL } from '@/lib/site';
import { cn } from '@/lib/utils';

export async function generateMetadata() {
  const t = await getTranslations('Business');
  return { title: 'Bouncinn Business', description: t('hero_sub') };
}

function FeatureRow({
  index,
  total,
  title,
  description,
  visual,
  reverse,
}: {
  index: number;
  total: number;
  title: string;
  description: string;
  visual: ReactNode;
  reverse?: boolean;
}) {
  return (
    <article className="grid items-center gap-10 border-t border-white/[0.08] py-12 md:grid-cols-2 md:gap-16 md:py-20">
      <div className={cn('max-w-md', reverse && 'md:order-2 md:justify-self-end')}>
        <Mono>
          <span className="text-white/80">{String(index).padStart(2, '0')}</span>
          <span className="mx-2 text-white/25">/</span>
          {String(total).padStart(2, '0')}
        </Mono>
        <h3 className="mt-4 text-[32px] font-extrabold leading-[0.98] tracking-[-0.04em] text-white md:text-[44px]">{title}</h3>
        <p className="mt-5 text-[16px] leading-relaxed text-white/55 md:text-[17px]">{description}</p>
      </div>
      <div className={cn('flex min-h-[420px] items-center justify-center rounded-[28px] bg-[#101010] px-5 py-10 ring-1 ring-white/[0.06] md:min-h-[560px] md:px-10', reverse && 'md:order-1')}>
        <div className="w-full">{visual}</div>
      </div>
    </article>
  );
}

export default async function BusinessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [t, { venues }] = await Promise.all([getTranslations('Business'), getDiscoverData(locale)]);

  const goers = venues.find((venue) => venue.goers.length >= 4)?.goers || venues.flatMap((venue) => venue.goers);

  const features = [
    { key: 'f1', visual: <BannerVisual /> },
    { key: 'f2', visual: <PushVisual /> },
    { key: 'f3', visual: <InstagramVisual goers={goers} /> },
    { key: 'f4', visual: <MatchVisual goers={goers} /> },
    { key: 'f5', visual: <CrmVisual /> },
  ];

  return (
    <SiteShell>
      {/* Hero: an event on the home banner, with the CRM panel beside it */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-14 pt-8 md:grid-cols-[1fr_1.1fr] md:px-8 md:pb-20 md:pt-20">
          <div>
            <Mono>{t('hero_eyebrow')}</Mono>
            <h1 className="mt-6 max-w-[15ch] text-[40px] font-extrabold leading-[0.95] tracking-[-0.05em] text-white sm:text-[56px] lg:text-[72px]">
              {t('hero_title')}
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-white/60 md:text-[19px]">{t('hero_sub')}</p>
            <CopyEmailButton className="mt-8 max-sm:w-full" />
          </div>

          {/* An event on the home banner (real capture) next to the CRM panel.
              The screenshot is in normal flow so the block's height always contains it. */}
          <div className="relative">
            <BrowserFrame
              src="/images/analytics.png"
              alt="Bouncinn Business"
              priority
              className="absolute right-0 top-[14%] w-[72%] md:w-[76%]"
            />
            <HomeBannerPhone
              priority
              sizes="(max-width: 768px) 45vw, 260px"
              className="relative z-10 w-[44%] max-w-[260px]"
            />
          </div>
        </div>
      </section>

      <Section className="py-0 md:py-0">
        {features.map((feature, index) => (
          <FeatureRow
            key={feature.key}
            index={index + 1}
            total={features.length}
            title={t(`${feature.key}_title`)}
            description={t(`${feature.key}_desc`)}
            visual={feature.visual}
            reverse={index % 2 === 1}
          />
        ))}
      </Section>

      <Section>
        <div className="border-t border-white/[0.08] pt-14 md:pt-24">
          <Mono>{t('hero_eyebrow')}</Mono>
          <h2 className="mt-6 max-w-[14ch] text-[48px] font-extrabold leading-[0.92] tracking-[-0.05em] text-white md:text-[96px]">
            {t('closing_title')}
          </h2>
          <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-sm text-[18px] leading-relaxed text-white/60">{t('closing_sub')}</p>
            <CopyEmailButton variant="light" className="max-sm:w-full" />
          </div>
        </div>
      </Section>

      <MobileCopyBar title="Bouncinn Business" subtitle={PARTNERSHIP_EMAIL} />
    </SiteShell>
  );
}
