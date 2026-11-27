import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Section({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cn('mx-auto w-full max-w-7xl scroll-mt-32 px-4 py-10 md:px-8 md:py-16', className)}>
      {children}
    </section>
  );
}

/** Small monospaced label used for metadata, indexes and kickers. */
export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white/45', className)}>
      {children}
    </span>
  );
}

export function LiveDot({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex size-1.5', className)} aria-hidden>
      <span className="absolute inset-0 rounded-full bg-[#FF3332] motion-safe:animate-[live-ping_1.8s_ease-out_infinite]" />
      <span className="relative size-1.5 rounded-full bg-[#FF3332]" />
    </span>
  );
}

/** Editorial section header: hairline, index kicker, large title, quiet link. */
export function SectionHeader({
  index,
  kicker,
  title,
  subtitle,
  actionHref,
  actionLabel,
}: {
  index?: string;
  kicker?: string;
  title: string;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <header className="mb-6 border-t border-white/[0.08] pt-5 md:mb-8">
      <div className="flex items-center justify-between gap-4">
        <Mono>
          {index && <span className="text-white/80">{index}</span>}
          {index && kicker && <span className="mx-2 text-white/25">/</span>}
          {kicker}
        </Mono>
        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="group flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white/45 transition-colors hover:text-white"
          >
            {actionLabel}
            <ArrowUpRight className="size-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
      <h2 className="mt-3 text-[32px] font-extrabold leading-[0.95] tracking-[-0.04em] text-white md:text-[52px]">{title}</h2>
      {subtitle && <p className="mt-2.5 text-[15px] text-white/50">{subtitle}</p>}
    </header>
  );
}

/** Sticky bottom CTA shown on phones only. */
export function MobileStickyCta({ href, title, subtitle, cta }: { href: string; title: string; subtitle: string; cta: string }) {
  const Tag = href.startsWith('/') ? Link : 'a';
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] md:hidden">
      <Tag
        href={href}
        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#111]/95 p-2 backdrop-blur-xl active:scale-[0.99]"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FF3332]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon.png" alt="" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold leading-tight text-white">{title}</span>
          <span className="block truncate text-[12px] text-white/50">{subtitle}</span>
        </span>
        <span className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-[13px] font-bold text-black">{cta}</span>
      </Tag>
    </div>
  );
}
