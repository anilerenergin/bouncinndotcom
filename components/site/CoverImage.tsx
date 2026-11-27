import { cn } from '@/lib/utils';

/**
 * Remote cover photo. Plain <img> on purpose: covers come from several CDNs
 * (bugece, bubilet, Supabase storage) that aren't all in next.config images.
 */
export function CoverImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src) {
    return (
      <div
        className={cn(
          'absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,51,50,0.35),transparent_45%),linear-gradient(135deg,#1f1f22,#0a0a0a)]',
          className,
        )}
        aria-hidden
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn('absolute inset-0 h-full w-full object-cover', className)}
    />
  );
}
