import { useTranslations } from 'next-intl';
import { PhoneFrame } from '@/components/site/PhoneFrame';
import { Section, SectionHeader } from '@/components/site/Section';

const FEATURES = [
  { key: 'f1', src: '/images/3.png', alt: 'Swipe' },
  // Real "Bounced" sheet; every avatar and name is blurred in the file itself.
  { key: 'f2', src: '/images/app-bounced.jpg', alt: 'Who is going', ratio: '750 / 1218' },
  { key: 'f3', src: '/images/1.png', alt: 'Home' },
  { key: 'f4', src: '/images/promotionimage.png', alt: 'QR code' },
] as Array<{ key: string; src: string; alt: string; ratio?: string }>;

export function AppFeatures() {
  const t = useTranslations('Home');

  return (
    <Section id="how-it-works">
      <SectionHeader index="04" kicker="Bouncinn" title={t('features_title')} subtitle={t('features_eyebrow')} />

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {FEATURES.map((feature, index) => (
          <article
            key={feature.key}
            className="group flex w-[78vw] max-w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] bg-[#111] ring-1 ring-white/[0.07] md:w-auto md:max-w-none"
          >
            <div className="relative h-[300px] overflow-hidden border-b border-white/[0.06] bg-[#151515]">
              <PhoneFrame
                src={feature.src}
                alt={feature.alt}
                ratio={feature.ratio}
                sizes="220px"
                className="absolute left-1/2 top-8 w-[200px] -translate-x-1/2 transition duration-700 group-hover:-translate-y-2"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#151515]" />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <span className="font-mono text-[11px] tracking-[0.12em] text-white/35">0{index + 1}</span>
              <h3 className="mt-2 text-[20px] font-bold leading-tight tracking-[-0.02em] text-white">{t(`${feature.key}_title`)}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-white/55">{t(`${feature.key}_desc`)}</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}
