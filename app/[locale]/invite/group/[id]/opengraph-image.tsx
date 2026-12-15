import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';

// Link-preview image for group invites (WhatsApp, iMessage, Telegram…).
// Generated so it never depends on a marketing asset that may change.

export const alt = 'Bouncinn';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Site' });
  const icon = await readFile(join(process.cwd(), 'public/images/icon.png'));
  const iconSrc = `data:image/png;base64,${icon.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 50% 0%, rgba(255,51,50,0.45), #0a0a0a 60%)',
          color: 'white',
          padding: 80,
        }}
      >
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: 44,
            background: '#FF3332',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={iconSrc} width={96} height={96} alt="" />
        </div>
        <div style={{ marginTop: 48, fontSize: 72, fontWeight: 800, textAlign: 'center', letterSpacing: -2 }}>
          {t('invite_title')}
        </div>
        <div style={{ marginTop: 20, fontSize: 32, color: 'rgba(255,255,255,0.6)' }}>bouncinn.com</div>
      </div>
    ),
    { ...size },
  );
}
