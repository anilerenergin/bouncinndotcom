'use client';

import { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown, Download } from 'lucide-react';
import { localizedPath, pathForLocale, routeFromPathname } from '@/lib/site';
import { cn } from '@/lib/utils';

const LANGUAGE_OPTIONS = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
];

function LanguageMenu() {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <details className="group relative text-xs font-bold text-white/80">
      <summary
        aria-label="Language"
        className="flex h-10 cursor-pointer list-none items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 transition-colors hover:border-white/25 [&::-webkit-details-marker]:hidden"
      >
        <span>{locale.toUpperCase()}</span>
        <ChevronDown className="size-3.5 text-white/45 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="absolute right-0 top-12 z-50 min-w-40 overflow-hidden rounded-2xl border border-white/10 bg-[#141414]/95 p-1 shadow-2xl backdrop-blur-xl">
        {LANGUAGE_OPTIONS.map((language) => (
          <Link
            key={language.code}
            href={pathForLocale(pathname, language.code)}
            className={cn(
              'flex items-center justify-between gap-4 rounded-xl px-4 py-3 text-sm transition-colors',
              language.code === locale ? 'text-white' : 'text-white/65 hover:bg-white/10 hover:text-white',
            )}
          >
            <span>{language.label}</span>
            {language.code === locale && <Check className="size-4 text-[#FF3332]" aria-hidden />}
          </Link>
        ))}
      </div>
    </details>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('Site');
  const route = routeFromPathname(pathname);

  const tabs = [
    { href: '/', label: t('tab_discover'), active: route === '/' },
    { href: '/business', label: t('tab_business'), active: route.startsWith('/business') },
    { href: '/blog', label: t('tab_blog'), active: route.startsWith('/blog') },
  ];

  return (
    <div className="font-inter min-h-screen overflow-x-clip bg-[#090909] text-white selection:bg-[#FF3332]/30">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-[#090909]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 md:px-6">
          <Link href={localizedPath(locale, '/')} className="flex shrink-0 items-center gap-2" aria-label="Bouncinn">
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-[18px]" />
            </span>
            <span className="text-[17px] font-black tracking-tight">BOUNCINN</span>
          </Link>

          <nav
            aria-label="Main"
            className="ml-6 hidden items-center rounded-full border border-white/10 bg-white/[0.03] p-1 md:flex"
          >
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={localizedPath(locale, tab.href)}
                aria-current={tab.active ? 'page' : undefined}
                className={cn(
                  'rounded-full px-4 py-2 text-[13px] font-bold transition-colors',
                  tab.active ? 'bg-white text-black' : 'text-white/65 hover:text-white',
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <LanguageMenu />
            <Link
              href={localizedPath(locale, '/download')}
              className="flex h-10 items-center gap-1.5 rounded-full bg-[#FF3332] px-4 text-[13px] font-extrabold text-white transition hover:bg-[#ff4a49] active:scale-95"
            >
              <Download className="size-4" aria-hidden />
              <span className="sm:hidden">{t('download_short')}</span>
              <span className="hidden sm:inline">{t('download')}</span>
            </Link>
          </div>
        </div>

        {/* Mobile tabs: full-width segmented control, like the app's toggles */}
        <nav aria-label="Main" className="px-4 pb-3 md:hidden">
          <div className="grid grid-cols-3 rounded-full border border-white/10 bg-white/[0.03] p-1">
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={localizedPath(locale, tab.href)}
                aria-current={tab.active ? 'page' : undefined}
                className={cn(
                  'truncate rounded-full px-3 py-2 text-center text-[13px] font-bold transition-colors',
                  tab.active ? 'bg-white text-black' : 'text-white/65',
                )}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <main className="pt-[calc(7.5rem+env(safe-area-inset-top))] md:pt-16">{children}</main>
    </div>
  );
}
