import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight } from 'lucide-react';
import { PhoneFrame } from '@/components/site/PhoneFrame';
import { Mono, Section } from '@/components/site/Section';
import { StoreBadges } from '@/components/site/StoreBadges';
import { localizedPath } from '@/lib/site';

export function HomeClosing() {
  const locale = useLocale();
  const t = useTranslations('Home');
  const raw = t('closing_title').split(' ');
  const words = raw.length > 2 && /\p{Extended_Pictographic}/u.test(raw[raw.length - 1])
    ? [...raw.slice(0, -2), `${raw[raw.length - 2]} ${raw[raw.length - 1]}`]
    : raw;

  return (
    <Section className="space-y-3">
      <div className="relative grid overflow-hidden rounded-[28px] bg-[#101010] ring-1 ring-white/[0.08] md:grid-cols-[1.1fr_0.9fr]">
        <div className="relative z-10 p-6 pt-10 sm:p-10 md:p-16">
          <Mono>Bouncinn</Mono>
          <h2 className="mt-5 max-w-[11ch] text-[52px] font-extrabold leading-[0.9] tracking-[-0.05em] text-white md:text-[96px]">
            {words.map((word, index) => (
              <span key={index} className="whitespace-nowrap">
                {word}
                {index < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h2>
          <p className="mt-6 max-w-sm text-[17px] leading-relaxed text-white/60 md:text-[19px]">{t('closing_sub')}</p>
          <StoreBadges className="mt-9" />
        </div>
        {/* Real app screen rising from the bottom edge, cropped by the panel */}
        <div className="relative h-[320px] md:h-auto md:min-h-[560px]">
          <PhoneFrame
            src="/images/3.png"
            alt="Bouncinn"
            sizes="300px"
            className="absolute left-1/2 top-4 w-[240px] -translate-x-1/2 md:top-16 md:w-[290px]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#101010]" />
        </div>
      </div>

      <Link
        href={localizedPath(locale, '/business')}
        className="group flex flex-col gap-4 rounded-[28px] border border-white/[0.08] p-6 transition-colors hover:border-white/20 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <span>
          <Mono>Bouncinn Business</Mono>
          <span className="mt-2 block text-[22px] font-bold tracking-[-0.02em] text-white">{t('business_teaser_title')}</span>
          <span className="mt-1 block text-[15px] text-white/55">{t('business_teaser_sub')}</span>
        </span>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-black transition group-hover:scale-105">
          <ArrowUpRight className="size-5" aria-hidden />
        </span>
      </Link>
    </Section>
  );
}
