'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Copy, Mail } from 'lucide-react';
import { PARTNERSHIP_EMAIL } from '@/lib/site';
import { cn } from '@/lib/utils';

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older in-app browsers (Instagram) without the async clipboard API.
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    return ok;
  }
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    if (!(await copyText(PARTNERSHIP_EMAIL))) return;
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };

  return { copied, copy };
}

/** Copies the partnership address instead of opening a mail app. */
export function CopyEmailButton({
  variant = 'primary',
  className,
}: {
  variant?: 'primary' | 'light' | 'quiet';
  className?: string;
}) {
  const t = useTranslations('Site');
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={cn(
        'group inline-flex items-center justify-center gap-2.5 transition active:scale-[0.98]',
        variant === 'primary' &&
          'h-14 rounded-full bg-[#FF3332] px-6 text-[15px] font-bold text-white hover:bg-[#ff4847]',
        variant === 'light' && 'h-14 rounded-full bg-white px-6 text-[15px] font-bold text-black hover:bg-white/90',
        variant === 'quiet' && 'font-mono text-[12px] uppercase tracking-[0.1em] text-white/55 hover:text-white',
        className,
      )}
    >
      {copied ? <Check className="size-4 shrink-0" aria-hidden /> : <Copy className="size-4 shrink-0 opacity-80" aria-hidden />}
      <span className={variant === 'quiet' ? undefined : 'normal-case'}>{copied ? t('email_copied') : PARTNERSHIP_EMAIL}</span>
    </button>
  );
}

/** Icon-only variant for the footer. */
export function CopyEmailIcon({ className }: { className?: string }) {
  const t = useTranslations('Site');
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? t('email_copied') : PARTNERSHIP_EMAIL}
      title={copied ? t('email_copied') : PARTNERSHIP_EMAIL}
      className={cn(
        'relative flex size-10 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:border-white/30 hover:text-white',
        className,
      )}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Mail className="size-4" aria-hidden />}
      {copied && (
        <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-black">
          {t('email_copied')}
        </span>
      )}
    </button>
  );
}

/** Phone-only sticky bar whose action copies the address. */
export function MobileCopyBar({ title, subtitle }: { title: string; subtitle: string }) {
  const t = useTranslations('Site');
  const { copied, copy } = useCopy();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] md:hidden">
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#111]/95 p-2 text-left backdrop-blur-xl active:scale-[0.99]"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FF3332]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon.png" alt="" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold leading-tight text-white">{title}</span>
          <span className="block truncate text-[12px] text-white/50">{copied ? t('email_copied') : subtitle}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-[13px] font-bold text-black">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? t('copied_short') : t('copy_email')}
        </span>
      </button>
    </div>
  );
}
