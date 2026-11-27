// Server-only. Turns a user id into an opaque, tamper-proof token so the public
// HTML never contains real user ids. AES-256-GCM with a server secret: tokens
// can't be read, forged or edited to point at another user or file.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

if (typeof window !== 'undefined') {
  throw new Error('avatar-token is server-only');
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function key() {
  const secret = process.env.AVATAR_TOKEN_SECRET;
  // Fail closed: without a real secret no tokens are issued (avatars are simply hidden).
  if (!secret || secret.length < 32) return null;
  return createHash('sha256').update(secret).digest();
}

export function avatarToken(userId: string): string | null {
  const k = key();
  if (!k || !UUID.test(userId)) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([cipher.update(userId.toLowerCase(), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

export function readAvatarToken(token: string): string | null {
  const k = key();
  if (!k || token.length > 200 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 12 + 16 + 1) return null;
    const decipher = createDecipheriv('aes-256-gcm', k, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const userId = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    return UUID.test(userId) ? userId : null;
  } catch {
    return null;
  }
}

/** Fixed origin + bucket; the only thing that varies is a validated UUID (no SSRF). */
export function blurredPhotoUrl(userId: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/blurred_user_photos/${userId}/1.jpg`;
}
