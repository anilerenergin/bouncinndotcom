// Server-side only. Turns the blog agent's Drive drafts (.txt, TR + EN in one file)
// into rows for public.blog_posts. See app/api/blog/import-drive/route.ts.
import { createSign, randomUUID } from 'node:crypto';
import { BLOG_CATEGORIES, type BlogFaq, type BlogSource } from '@/lib/blog';

export type ImportedPost = {
  locale: 'tr' | 'en';
  slug: string;
  title: string;
  excerpt: string | null;
  short_answer: string | null;
  body: string;
  faq: BlogFaq[];
  sources: BlogSource[];
  cover_alt: string | null;
  meta_title: string | null;
  meta_description: string | null;
};

export type ParsedDraft = {
  category: string;
  geoQuestions: string[];
  notes: string | null;
  posts: ImportedPost[];
};

/** Fields that close the multi-line Text, FAQ and Sources blocks. */
const FIELD = /^\*\*(Title \(H1\)|Slug|Summary|Short answer|Text|FAQ|Sources|Cover alt text|Page title|Meta description):\*\*\s*(.*)$/;
const SECTION = /^\*\*(BİLGİ BLOĞU|TÜRKÇE|ENGLISH)\b[^*]*\*\*\s*$/;

function clean(text: string) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/^\uFEFF/, '')
    // Some exports escape Markdown (\*\*, \-, \#): the draft is meant to keep the marks as written.
    .replace(/\\([*_#\-\[\]()>!.`+])/g, '$1')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n');
}

function slugify(value: string) {
  return value
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/['’‘`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFaq(lines: string[], locale: 'tr' | 'en'): BlogFaq[] {
  const q = locale === 'tr' ? /^-\s*Soru:\s*/ : /^-\s*Question:\s*/;
  const a = locale === 'tr' ? /^\s*Cevap:\s*/ : /^\s*Answer:\s*/;
  const items: BlogFaq[] = [];
  for (const line of lines) {
    if (q.test(line)) items.push({ q: line.replace(q, '').trim(), a: '' });
    else if (a.test(line) && items.length) items[items.length - 1].a = line.replace(a, '').trim();
    else if (line.trim() && items.length) items[items.length - 1].a += ` ${line.trim()}`;
  }
  return items.filter((item) => item.q && item.a);
}

function parseSources(lines: string[]): BlogSource[] {
  return lines
    .map((line) => line.replace(/^-\s*/, '').trim())
    .map((line) => {
      const match = line.match(/^(.*?)\s+[–—-]\s+(https?:\/\/\S+)$/) || line.match(/^\[(.*?)\]\((https?:\/\/[^)]+)\)$/);
      return match ? { title: match[1].trim(), url: match[2].trim() } : null;
    })
    .filter((item): item is BlogSource => Boolean(item));
}

function parseLanguage(lines: string[], locale: 'tr' | 'en'): ImportedPost | null {
  const fields: Record<string, string[]> = {};
  let current: string | null = null;
  for (const line of lines) {
    const match = line.match(FIELD);
    if (match) {
      current = match[1];
      fields[current] = match[2] ? [match[2]] : [];
    } else if (current) {
      fields[current].push(line);
    }
  }
  const one = (key: string) => (fields[key] || []).join(' ').replace(/\s+/g, ' ').trim() || null;
  const block = (key: string) => (fields[key] || []).join('\n').replace(/^\n+|\n+$/g, '');

  const title = one('Title (H1)');
  const body = block('Text');
  if (!title || !body) return null;
  // "slug (yayındaki adres; değiştirme)" → first token only.
  const slug = slugify((one('Slug') || '').split(/\s|\(/)[0] || title);
  if (!slug) return null;

  return {
    locale,
    slug,
    title,
    excerpt: one('Summary'),
    short_answer: one('Short answer'),
    body,
    faq: parseFaq(fields.FAQ || [], locale),
    sources: parseSources((fields.Sources || []).filter((l) => l.trim())),
    cover_alt: one('Cover alt text'),
    meta_title: one('Page title'),
    meta_description: one('Meta description'),
  };
}

/** Parses one draft file. Returns null when it holds no Turkish post. */
export function parseDraft(raw: string): ParsedDraft | null {
  const text = clean(raw);
  const sections: Record<string, string[]> = {};
  let current = 'BİLGİ BLOĞU';
  for (const line of text.split('\n')) {
    const match = line.match(SECTION);
    if (match) { current = match[1]; sections[current] = []; continue; }
    (sections[current] ||= []).push(line);
  }

  const info = sections['BİLGİ BLOĞU'] || [];
  const infoValue = (label: RegExp) => info.find((l) => label.test(l))?.replace(label, '').trim() || '';
  const rawCategory = slugify(infoValue(/^-\s*Kategori:\s*/));
  const category = (BLOG_CATEGORIES as readonly string[]).includes(rawCategory) ? rawCategory : 'rehber';
  const geoQuestions = infoValue(/^-\s*GEO soruları:\s*/).split(/[,\s]+/).filter((q) => /^[A-Z]\d+$/.test(q));

  // Everything in the info block from "Kontrol edilecekler" on, plus the chosen keywords.
  const notesStart = info.findIndex((l) => /^-\s*Kontrol edilecekler:/.test(l));
  const keywordLines = info.filter((l) => /^-\s*Anahtar kelimeler/.test(l));
  const notes = [
    ...keywordLines,
    ...(notesStart >= 0 ? info.slice(notesStart).filter((l) => l.trim() && !/^-\s*Anahtar kelimeler/.test(l)) : []),
  ].join('\n').trim() || null;

  const tr = parseLanguage(sections['TÜRKÇE'] || [], 'tr');
  if (!tr) return null;
  const en = parseLanguage(sections.ENGLISH || [], 'en');
  return { category, geoQuestions, notes, posts: en ? [tr, en] : [tr] };
}

export function newTranslationGroup() {
  return randomUUID();
}

// ---- Google Drive (service account, read-only) ----

type ServiceAccount = { client_email: string; private_key: string };

function base64url(input: string | Buffer) {
  return Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function driveToken(): Promise<string> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set');
  const account = JSON.parse(raw) as ServiceAccount;
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64url(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/drive.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claims}`);
  const signature = base64url(signer.sign(account.private_key.replace(/\\n/g, '\n')));

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${signature}` }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Google token request failed (${response.status})`);
  return ((await response.json()) as { access_token: string }).access_token;
}

export type DriveDraftFile = { id: string; name: string; createdTime: string };

/** Lists the agent's drafts: plain-text files in the folder, leaving out the guide and the style examples. */
export async function listDriveDrafts(folderId: string): Promise<{ token: string; files: DriveDraftFile[] }> {
  const token = await driveToken();
  const query = `'${folderId}' in parents and mimeType = 'text/plain' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,createdTime)&orderBy=createdTime&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!response.ok) throw new Error(`Drive list failed (${response.status})`);
  const files = ((await response.json()) as { files: DriveDraftFile[] }).files || [];
  return { token, files: files.filter((f) => !/^00\b/.test(f.name) && !/\((örnek|revize)\b/i.test(f.name)) };
}

export async function downloadDriveFile(token: string, id: string) {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Drive download failed (${response.status})`);
  return response.text();
}
