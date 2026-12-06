import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDown } from 'lucide-react';
import { AvatarStack } from '@/components/site/AvatarStack';
import { PhoneFrame } from '@/components/site/PhoneFrame';
import { StoreBadges } from '@/components/site/StoreBadges';
import { formatCount, localizedPath } from '@/lib/site';

export function HomeHero({
  weeklyCheckins,
  goers,
}: {
  weeklyCheckins: number;
  goers: string[];
}) {
  const locale = useLocale();
  const t = useTranslations('Home');

  return (
    <section className="relative overflow-hidden border-b border-white/[0.08]">
      <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 pt-8 md:grid-cols-[1.15fr_0.85fr] md:gap-6 md:px-8 md:pt-20">
        <div className="md:pb-20">
          <h1 className="max-w-[12ch] text-[46px] font-extrabold leading-[0.92] tracking-[-0.05em] text-white sm:text-[68px] lg:text-[92px]">
            {t('hero_title')}
          </h1>
          <p className="mt-6 max-w-[26rem] text-[17px] leading-relaxed text-white/60 md:text-[19px]">{t('hero_sub')}</p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              href={localizedPath(locale, '/download')}
              className="flex h-13 items-center justify-center rounded-full bg-[#FF3332] px-7 text-[15px] font-bold text-white transition-colors hover:bg-[#ff4847] active:scale-[0.98] max-sm:w-full"
            >
              {t('hero_cta')}
            </Link>
            <a
              href="#popular-events"
              className="group flex items-center gap-2 text-[12px] uppercase tracking-[0.12em] text-white/55 transition-colors hover:text-white"
            >
              {t('hero_secondary')}
              <ArrowDown className="size-3.5 transition group-hover:translate-y-0.5" aria-hidden />
            </a>
          </div>

          {weeklyCheckins > 0 && (
            <div className="mt-10 flex items-center gap-3 border-t border-white/[0.08] pt-5">
              <AvatarStack photos={goers} max={4} size="lg" ringClassName="ring-[#090909]" />
              <p className="text-[14px] leading-snug text-white/55">
                {t.rich('hero_live', {
                  count: formatCount(weeklyCheckins, locale),
                  b: (chunks) => <b className="font-semibold text-white">{chunks}</b>,
                })}
              </p>
            </div>
          )}

          <StoreBadges size="sm" className="mt-8 hidden md:flex" />
        </div>

        {/* Swipe in the middle, home + detail behind it (as in the brief). All three are shown whole. */}
        <div className="flex items-center justify-center pb-12 md:pb-20">
          <div className="relative w-full max-w-[460px]">
            <PhoneFrame
              src="/images/app-home-v2.png"
              alt="Bouncinn home"
              sizes="(max-width: 768px) 38vw, 200px"
              className="absolute left-0 top-12 w-[38%] opacity-50"
            />
            <PhoneFrame
              src="/images/app-event-v2.png"
              alt="Bouncinn event detail"
              sizes="(max-width: 768px) 38vw, 200px"
              className="absolute right-0 top-12 w-[38%] opacity-50"
            />
            <PhoneFrame
              src="/images/app-social-v2.png"
              alt="Bouncinn swipe"
              priority
              sizes="(max-width: 768px) 52vw, 260px"
              className="relative z-10 mx-auto w-[52%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
