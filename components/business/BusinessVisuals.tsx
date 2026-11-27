import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send } from 'lucide-react';
import { AvatarStack, BlurAvatar } from '@/components/site/AvatarStack';
import { PhoneFrame } from '@/components/site/PhoneFrame';
import { cn } from '@/lib/utils';

// Real app captures. app-bounced.jpg has every avatar and name blurred at the
// pixel level, so no real user is identifiable on the public site.
const HOME_BANNER = '/images/app-home-banner.jpg';
const BOUNCED_SHEET = '/images/app-bounced.jpg';

export function BrowserFrame({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn('overflow-hidden rounded-xl bg-[#0d0d0d] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.12]', className)}>
      <div className="flex h-6 items-center gap-1.5 border-b border-white/[0.06] px-3">
        <span className="size-2 rounded-full bg-white/20" />
        <span className="size-2 rounded-full bg-white/20" />
        <span className="size-2 rounded-full bg-white/20" />
      </div>
      <div className="relative aspect-[2848/1492]">
        <Image src={src} alt={alt} fill sizes="(max-width: 768px) 100vw, 720px" priority={priority} className="object-cover object-left-top" />
      </div>
    </div>
  );
}

/** The app's home screen with the sponsored banner (real capture). */
export function HomeBannerPhone({ className, priority, sizes = '280px' }: { className?: string; priority?: boolean; sizes?: string }) {
  return <PhoneFrame src={HOME_BANNER} alt="Bouncinn home banner" fit="cover" ratio="750 / 1294" priority={priority} sizes={sizes} className={className} />;
}

/** 1 — The event on the home banner. */
export function BannerVisual() {
  return <HomeBannerPhone className="mx-auto w-[250px] sm:w-[280px]" />;
}

/** 2 — Push notification on a plain lock screen. */
export function PushVisual() {
  const t = useTranslations('Business');
  return (
    <PhoneFrame frameRatio="9 / 12" className="mx-auto w-[250px] sm:w-[280px]">
      <div className="absolute inset-0 bg-black" />
      <div className="relative flex h-full flex-col items-center px-3 pt-10 text-white">
        <p className="text-[12px] font-medium text-white/70">{t('push_date')}</p>
        <p className="text-[64px] font-semibold leading-none tracking-[-0.03em]">{t('push_time')}</p>
        <div className="mt-8 w-full rounded-[18px] bg-[#1f1f1f] p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-5 items-center justify-center rounded-[6px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-3" />
            </span>
            <span className="text-[10px] font-semibold tracking-wide text-white/80">{t('push_app')}</span>
            <span className="ml-auto text-[10px] text-white/45">{t('push_now')}</span>
          </div>
          <p className="mt-2 text-[13px] font-semibold leading-snug">{t('push_title')}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-white/70">{t('push_body')}</p>
        </div>
      </div>
    </PhoneFrame>
  );
}

/** 3 — A type-led 4:5 Instagram post made for the event. */
export function InstagramVisual({ goers }: { goers: string[] }) {
  const t = useTranslations('Business');
  const tHome = useTranslations('Home');
  return (
    <div className="mx-auto w-full max-w-[330px] overflow-hidden rounded-[20px] bg-black text-white ring-1 ring-white/10">
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <span className="rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]">
          <span className="flex size-7 items-center justify-center rounded-full border-2 border-black bg-[#FF3332]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/icon.png" alt="" className="size-3.5" />
          </span>
        </span>
        <span className="leading-tight">
          <span className="block text-[13px] font-semibold">{t('ig_handle')}</span>
          <span className="block text-[11px] text-white/50">{t('ig_sponsored')}</span>
        </span>
        <MoreHorizontal className="ml-auto size-5 text-white/70" aria-hidden />
      </div>
      <div className="relative flex aspect-[4/5] flex-col justify-between border-y border-white/[0.08] bg-[#0b0b0b] p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">Bouncinn ×</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF3332]">● {tHome('live')}</span>
        </div>
        <p className="text-[34px] font-extrabold leading-[0.92] tracking-[-0.05em]">{t('ig_caption')}</p>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AvatarStack photos={goers} max={4} size="md" ringClassName="ring-[#0b0b0b]" />
            <span className="text-[12px] text-white/60">{tHome('going')}</span>
          </span>
          <span className="rounded-full bg-[#FF3332] px-3 py-1.5 text-[11px] font-bold">{tHome('bounce_in')}</span>
        </div>
      </div>
      <div className="flex items-center gap-4 px-3.5 py-3">
        <Heart className="size-6 fill-[#FF3332] text-[#FF3332]" aria-hidden />
        <MessageCircle className="size-6" aria-hidden />
        <Send className="size-6" aria-hidden />
        <Bookmark className="ml-auto size-6" aria-hidden />
      </div>
    </div>
  );
}

/** 4 — The app's "Bounced" sheet (real capture, blurred) plus the match. */
export function MatchVisual({ goers }: { goers: string[] }) {
  const t = useTranslations('Business');
  return (
    <div className="relative mx-auto w-full max-w-[380px] pb-8">
      <PhoneFrame src={BOUNCED_SHEET} alt="Who bounced in" fit="cover" ratio="750 / 1218" className="w-[250px] sm:w-[280px]" />
      <div className="absolute bottom-0 right-0 w-[180px] rounded-[22px] bg-[#FF3332] p-4 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:w-[190px]">
        <div className="flex">
          <BlurAvatar src={goers[0]} className="size-12 ring-[3px] ring-[#FF3332]" />
          <BlurAvatar src={goers[1]} className="-ml-3 size-12 ring-[3px] ring-[#FF3332]" />
        </div>
        <p className="mt-3 text-[22px] font-extrabold leading-none tracking-[-0.03em]">{t('match')}</p>
        <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white/75">{t('match_sub')}</p>
      </div>
    </div>
  );
}

/** 5 — Bouncinn Business panel. */
export function CrmVisual() {
  return (
    <div className="relative pb-[16%] pr-[8%]">
      <BrowserFrame src="/images/analytics.png" alt="Bouncinn Business dashboard" />
      <BrowserFrame src="/images/guestmanage.png" alt="Guest list" className="absolute bottom-0 right-0 w-[60%]" />
    </div>
  );
}
