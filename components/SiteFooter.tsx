'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { CopyEmailIcon } from '@/components/site/CopyEmailButton';
import { StoreBadges } from '@/components/site/StoreBadges';
import { localizedPath, routeFromPathname } from '@/lib/site';

export function SiteFooter() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('Site');

  // Admin, staff and the standalone download page have their own chrome.
  const route = routeFromPathname(pathname);
  if (route.startsWith('/admin') || route.startsWith('/staff') || route.startsWith('/invite') || route === '/download') return null;

  const links = [
    { href: '/', label: t('tab_discover') },
    { href: '/business', label: t('tab_business') },
    { href: '/blog', label: t('tab_blog') },
    { href: '/download', label: t('download') },
    { href: '/#sss', label: t('faq') },
    { href: '/contact', label: t('contact') },
    { href: '/legal', label: t('legal') },
    { href: '/delete-account', label: t('delete_account') },
  ];

  return (
    <footer className="font-inter relative z-10 w-full border-t border-white/[0.06] bg-[#090909] pb-[calc(6rem+env(safe-area-inset-bottom))] pt-12 text-white md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 md:grid-cols-[1.2fr_1fr_auto] md:px-6">
        <div>
          <Link href={localizedPath(locale, '/')} className="inline-flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#FF3332]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/icon.png" alt="" className="size-[18px]" />
            </span>
            <span className="text-[17px] font-black tracking-tight">BOUNCINN</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm text-white/50">{t('tagline')}</p>
          <p className="mt-4 text-[13px] leading-[1.8] text-white/45">
            {[
              ['contact_general', 'hello@bouncinn.com'],
              ['contact_support', 'support@bouncinn.com'],
              ['contact_partnership', 'partnership@bouncinn.com'],
            ].map(([key, email]) => (
              <span key={email} className="block">
                {t(key)}:{' '}
                <a href={`mailto:${email}`} className="transition-colors hover:text-white">
                  {email}
                </a>
              </span>
            ))}
          </p>
          <div className="mt-5 flex gap-2">
            <a
              href="https://www.instagram.com/bouncinnapp"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex size-10 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:border-white/30 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
              </svg>
            </a>
            <CopyEmailIcon />
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm font-semibold text-white/60 sm:grid-cols-3 md:grid-cols-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href.startsWith('/#') ? `${localizedPath(locale, '/')}${link.href.slice(1)}` : localizedPath(locale, link.href)}
                className="transition-colors hover:text-white">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <StoreBadges size="sm" className="md:flex-col md:items-end" />
      </div>

      <div className="mx-auto mt-10 max-w-7xl px-4 text-xs text-white/30 md:px-6">
        © {new Date().getFullYear()} {t('footer_rights')}
      </div>
    </footer>
  );
}
