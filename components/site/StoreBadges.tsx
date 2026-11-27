import { AppStoreLink } from '@/components/ui/AppStoreLink';
import { PLAY_STORE_URL } from '@/lib/site';
import { cn } from '@/lib/utils';

export function StoreBadges({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' }) {
  const height = size === 'sm' ? 'h-10' : 'h-12';

  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <AppStoreLink ariaLabel="App Store" className="transition-transform active:scale-95 hover:opacity-90">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/app-store-badge.svg" alt="Download on the App Store" className={cn(height, 'w-auto')} />
      </AppStoreLink>
      <a
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Google Play"
        className="transition-transform active:scale-95 hover:opacity-90"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/google-play-badge.svg" alt="Get it on Google Play" className={cn(height, 'w-auto')} />
      </a>
    </div>
  );
}
