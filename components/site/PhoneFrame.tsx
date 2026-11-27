import Image from 'next/image';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PhoneFrameProps = {
  src?: string;
  alt?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  /**
   * How a screenshot sits in the frame. `cover` fills it (full-screen captures);
   * `top` / `bottom` keep the whole capture at full width and let the screen's
   * own #121212 background fill the rest (partial captures).
   */
  fit?: 'cover' | 'top' | 'bottom';
  /** Width/height of a partial capture: rendered as a plain rounded screenshot, no bezel. */
  ratio?: string;
  /** Custom shape for a built screen that keeps the bezel (e.g. a cropped lock screen). */
  frameRatio?: string;
  children?: ReactNode;
};

const FIT_CLASS = {
  cover: 'object-cover object-top',
  top: 'object-contain object-top',
  bottom: 'object-contain object-bottom',
};

/** iPhone-style frame around a real app screenshot (or children). */
export function PhoneFrame({ src, alt = '', className, priority, sizes = '280px', fit = 'cover', ratio, frameRatio, children }: PhoneFrameProps) {
  // Partial captures are shown as-is: a rounded screenshot card, no device bezel.
  if (ratio) {
    return (
      <div
        className={cn('relative overflow-hidden rounded-[28px] bg-[#121212] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] ring-1 ring-white/10', className)}
        style={{ aspectRatio: ratio }}
      >
        {src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={FIT_CLASS[fit]} /> : children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative rounded-[2.6rem] bg-[#0b0b0b] p-[7px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] ring-1 ring-white/15',
        className,
      )}
      style={{ aspectRatio: frameRatio || '9 / 19.5' }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2.15rem] bg-[#121212]">
        {src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={FIT_CLASS[fit]} /> : children}
      </div>
      {<div className="pointer-events-none absolute left-1/2 top-[13px] h-[18px] w-[30%] -translate-x-1/2 rounded-full bg-black" />}
    </div>
  );
}
