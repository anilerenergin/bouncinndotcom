'use client';

import { useEffect, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TocItem } from '@/components/blog/Markdown';

/** Sticky table of contents with the current section highlighted, plus a reading progress bar. */
export function BlogToc({
  items,
  title,
  copyLabel,
  copiedLabel,
}: {
  items: TocItem[];
  title: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const article = document.getElementById('blog-article');
      if (article) {
        const rect = article.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
        setProgress(p);
      }
      let current = 0;
      items.forEach((item, index) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top < 140) current = index;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <>
      <div className="fixed left-0 top-0 z-[60] h-0.5 bg-[#FF3332] transition-[width] duration-100" style={{ width: `${progress * 100}%` }} aria-hidden />
      {items.length > 0 && (
        <nav aria-label={title} className="sticky top-24 hidden self-start lg:block">
          <b className="mb-3 block text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">{title}</b>
          <ol className="flex flex-col border-l border-white/[0.08]">
            {items.map((item, index) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={cn(
                    '-ml-px block border-l py-1.5 pl-3.5 text-[13px] leading-snug transition-colors',
                    index === active ? 'border-[#FF3332] text-white' : 'border-transparent text-white/50 hover:text-white',
                  )}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={copy}
            className="mt-6 flex h-9 items-center gap-2 rounded-full border border-white/10 px-3.5 text-[12px] font-bold text-white/70 transition hover:border-white/30 hover:text-white"
          >
            {copied ? <Check className="size-3.5 text-[#FF3332]" aria-hidden /> : <Link2 className="size-3.5" aria-hidden />}
            {copied ? copiedLabel : copyLabel}
          </button>
        </nav>
      )}
    </>
  );
}
