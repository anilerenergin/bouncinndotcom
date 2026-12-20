import Link from 'next/link';
import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { Section, SectionHeader } from '@/components/site/Section';
import type { FaqItem } from '@/lib/seo';

/** Turns e-mail addresses and the delete-account address in an answer into links. */
function linkify(text: string, deleteAccountHref: string): ReactNode[] {
  const parts = text.split(/(\b[\w.+-]+@bouncinn\.com\b|bouncinn\.com\/delete-account)/g);
  return parts.map((part, index) => {
    if (/@bouncinn\.com$/.test(part)) {
      return (
        <a key={index} href={`mailto:${part}`} className="text-white underline decoration-white/30 underline-offset-2 hover:decoration-white">
          {part}
        </a>
      );
    }
    if (part === 'bouncinn.com/delete-account') {
      return (
        <Link key={index} href={deleteAccountHref} className="text-white underline decoration-white/30 underline-offset-2 hover:decoration-white">
          {part}
        </Link>
      );
    }
    return part;
  });
}

export function FaqSection({
  id = 'sss',
  index,
  kicker,
  title,
  subtitle,
  introTitle,
  introText,
  links,
  items,
  deleteAccountHref,
}: {
  id?: string;
  index?: string;
  kicker: string;
  title: string;
  subtitle?: string;
  introTitle: string;
  introText: string;
  links: Array<{ href: string; label: string }>;
  items: FaqItem[];
  deleteAccountHref: string;
}) {
  return (
    <Section id={id}>
      <SectionHeader index={index} kicker={kicker} title={title} subtitle={subtitle} />
      <div className="grid items-start gap-4 md:grid-cols-[0.8fr_1.2fr]">
        <aside className="rounded-[24px] bg-[#111] p-6 ring-1 ring-white/[0.07] md:sticky md:top-24 md:p-7">
          <h3 className="text-[24px] font-extrabold leading-[1.05] tracking-[-0.03em] text-white md:text-[28px]">{introTitle}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-white/55">{introText}</p>
          <div className="mt-5 flex flex-col gap-2 text-[14px] font-semibold text-white/70">
            {links.map((link) =>
              link.href.startsWith('/') ? (
                <Link key={link.href} href={link.href} className="transition-colors hover:text-white">
                  {link.label} →
                </Link>
              ) : (
                <a key={link.href} href={link.href} className="transition-colors hover:text-white">
                  {link.label} →
                </a>
              ),
            )}
          </div>
        </aside>

        <div className="flex flex-col gap-2">
          {items.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              className="group rounded-[20px] bg-[#111] ring-1 ring-white/[0.07] transition-shadow open:ring-white/20"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-[18px] text-[16px] font-bold tracking-[-0.01em] text-white [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70 transition group-open:rotate-45 group-open:border-[#FF3332] group-open:bg-[#FF3332] group-open:text-white">
                  <Plus className="size-4" aria-hidden />
                </span>
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-[1.65] text-white/60">{linkify(item.a, deleteAccountHref)}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
