'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle, ArrowLeft, CheckCircle2, Eye, EyeOff, ExternalLink, ImagePlus, Loader2, Plus, Save, Send, Trash2, Upload, X,
} from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import ConfirmDeleteDialog from '@/components/admin/ConfirmDeleteDialog';
import { Field, Section, TextField, inputCls, selectCls, textareaCls } from '@/components/admin/AdminFormFields';
import { Markdown, slugify } from '@/components/blog/Markdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BLOG_CATEGORIES, categoryLabel, type BlogFaq, type BlogSource } from '@/lib/blog';
import { localizedPath } from '@/lib/site';
import { supabase } from '@/lib/supabase';

const BUCKET = 'blog';
/** Images of drafts are kept apart; publishing moves them to BUCKET (see scripts/blog-agent.sql). */
const DRAFT_BUCKET = 'blog-drafts';
const DRAFT_MARK = `/storage/v1/object/public/${DRAFT_BUCKET}/`;

/** Copies every draft image a post uses (cover and inline) into the public bucket and rewrites the links. */
async function promoteDraftImages(coverUrl: string, body: string) {
  const urls = new Set<string>();
  if (coverUrl.includes(DRAFT_MARK)) urls.add(coverUrl);
  for (const match of body.matchAll(/https?:\/\/[^\s)"']+/g)) if (match[0].includes(DRAFT_MARK)) urls.add(match[0]);
  const moved: string[] = [];
  let cover = coverUrl;
  let text = body;
  for (const url of urls) {
    const path = decodeURIComponent(url.split(DRAFT_MARK)[1].split('?')[0]);
    const { data: file, error: downErr } = await supabase.storage.from(DRAFT_BUCKET).download(path);
    if (downErr || !file) throw new Error(`Could not read the draft image ${path}: ${downErr?.message || 'missing'}`);
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'image/webp', cacheControl: '31536000', upsert: true });
    if (upErr) throw new Error(`Could not publish the image ${path}: ${upErr.message}`);
    const publicUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    if (cover === url) cover = publicUrl;
    text = text.split(url).join(publicUrl);
    moved.push(path);
  }
  return { cover, body: text, moved };
}

type Form = {
  locale: 'tr' | 'en' | 'de';
  slug: string;
  status: 'draft' | 'published';
  category: string;
  title: string;
  excerpt: string;
  short_answer: string;
  body: string;
  faq: BlogFaq[];
  sources: BlogSource[];
  cover_url: string;
  cover_alt: string;
  meta_title: string;
  meta_description: string;
  geo_questions: string;
  featured: boolean;
  reading_minutes: string;
  author_name: string;
  published_at: string | null;
  translation_group: string | null;
};

const empty = (): Form => ({
  locale: 'tr', slug: '', status: 'draft', category: 'rehber', title: '', excerpt: '', short_answer: '', body: '',
  faq: [], sources: [], cover_url: '', cover_alt: '', meta_title: '', meta_description: '', geo_questions: '',
  featured: false, reading_minutes: '', author_name: 'Bouncinn Ekibi', published_at: null, translation_group: null,
});

/** Languages a post can be written in. A post and its translations share translation_group. */
const LANGUAGES = [
  { code: 'tr', label: 'Turkish', short: 'TR' },
  { code: 'en', label: 'English', short: 'EN' },
] as const;

type Sibling = { id: string; locale: string; status: string };
type SourceText = { locale: string; title: string; excerpt: string; short_answer: string; body: string; faq: BlogFaq[] };

/** Covers are shown up to ~1250 px wide, ~2500 px on sharp screens. Below this they look soft. */
const MIN_COVER_WIDTH = 1600;

/**
 * Resizes an image in the browser and returns a WebP blob.
 * crop = true: centre-crops to exactly width×height (covers).
 * crop = false: scales down to fit inside width×height, keeps the ratio (images inside the text).
 */
async function toWebp(bitmap: ImageBitmap, width: number, height: number, crop: boolean, maxBytes: number): Promise<Blob> {
  let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height, dw: number, dh: number;
  if (crop) {
    const target = width / height;
    if (sw / sh > target) { sw = Math.round(sh * target); sx = Math.round((bitmap.width - sw) / 2); }
    else { sh = Math.round(sw / target); sy = Math.round((bitmap.height - sh) / 2); }
    dw = Math.min(width, sw); dh = Math.round(dw / target);
  } else {
    const scale = Math.min(1, width / sw, height / sh);
    dw = Math.round(sw * scale); dh = Math.round(sh * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = dw; canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, dw, dh);
  const qualities = [0.9, 0.86, 0.82, 0.78];
  for (const quality of qualities) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob) throw new Error('Could not encode the image');
    if (blob.size <= maxBytes || quality === qualities[qualities.length - 1]) return blob;
  }
  throw new Error('Could not encode the image');
}

/** Uploads an image; returns its public URL and the width of the original, to warn about small photos. */
async function uploadImage(file: File, folder: string, kind: 'cover' | 'inline', bucket: string = BUCKET): Promise<{ url: string; sourceWidth: number }> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > 20 * 1024 * 1024) throw new Error('The original image must be 20 MB or smaller.');
  const bitmap = await createImageBitmap(file);
  const sourceWidth = bitmap.width;
  // Covers: 2400×1350 so they stay sharp on large and high-density screens. Inline images: up to 2000 px wide.
  const blob = kind === 'cover'
    ? await toWebp(bitmap, 2400, 1350, true, 600 * 1024)
    : await toWebp(bitmap, 2000, 2400, false, 450 * 1024);
  bitmap.close();
  const path = `${folder || 'draft'}/${kind}-${crypto.randomUUID().slice(0, 8)}.webp`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return { url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl, sourceWidth };
}

async function revalidatePublicBlog() {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    await fetch('/api/blog/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  } catch {
    /* the public cache refreshes on its own within 5 minutes */
  }
}

function Counter({ value, max }: { value: string; max: number }) {
  const n = value.length;
  return <span className={`ml-2 font-mono text-[10px] ${n > max ? 'text-live-red' : 'text-white/35'}`}>{n}/{max}</span>;
}

export default function BlogEditView({ id, fromId, targetLocale }: { id?: string; fromId?: string; targetLocale?: Form['locale'] }) {
  const router = useRouter();
  const params = useParams();
  const currentLocale = (params.locale as string) || 'en';
  const [form, setForm] = useState<Form>(empty);
  const [postId, setPostId] = useState<string | undefined>(id);
  const [isLoading, setIsLoading] = useState(Boolean(id || fromId));
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState<'cover' | 'inline' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [preview, setPreview] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [siblings, setSiblings] = useState<Sibling[]>([]);
  const [source, setSource] = useState<SourceText | null>(null);
  const [coverWidth, setCoverWidth] = useState<number | null>(null);
  // The blog agent's notes on its draft (what to check, chosen keywords).
  const [importNotes, setImportNotes] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const inlineInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data, error: err } = await supabase.from('blog_posts').select('*').eq('id', id).single();
      if (err || !data) { setError(err?.message || 'Post not found.'); setIsLoading(false); return; }
      setForm({
        locale: data.locale, slug: data.slug, status: data.status, category: data.category, title: data.title,
        excerpt: data.excerpt || '', short_answer: data.short_answer || '', body: data.body || '',
        faq: Array.isArray(data.faq) ? data.faq : [], sources: Array.isArray(data.sources) ? data.sources : [],
        cover_url: data.cover_url || '', cover_alt: data.cover_alt || '', meta_title: data.meta_title || '',
        meta_description: data.meta_description || '', geo_questions: (data.geo_questions || []).join(', '),
        featured: Boolean(data.featured), reading_minutes: data.reading_minutes ? String(data.reading_minutes) : '',
        author_name: data.author_name || 'Bouncinn Ekibi', published_at: data.published_at,
        translation_group: data.translation_group || null,
      });
      setImportNotes(data.status === 'draft' ? data.import_notes || null : null);
      setIsLoading(false);
    })();
  }, [id]);

  // New translation of an existing post: same group, cover, category and settings; the text is written fresh.
  useEffect(() => {
    if (id || !fromId) return;
    let cancelled = false;
    supabase.from('blog_posts').select('*').eq('id', fromId).single().then(({ data, error: err }) => {
      if (cancelled) return;
      if (err || !data) { setError(err?.message || 'Original post not found.'); setIsLoading(false); return; }
      setForm({
        ...empty(),
        locale: targetLocale || (data.locale === 'tr' ? 'en' : 'tr'),
        category: data.category, cover_url: data.cover_url || '', geo_questions: (data.geo_questions || []).join(', '),
        author_name: data.author_name || 'Bouncinn Ekibi', reading_minutes: '', translation_group: data.translation_group,
      });
      setSource({
        locale: data.locale, title: data.title, excerpt: data.excerpt || '', short_answer: data.short_answer || '',
        body: data.body || '', faq: Array.isArray(data.faq) ? data.faq : [],
      });
      setIsLoading(false);
    });
    return () => { cancelled = true; };
  }, [id, fromId, targetLocale]);

  // The other language versions of this post, for the language tabs.
  useEffect(() => {
    const group = form.translation_group;
    if (!group) return;
    let cancelled = false;
    supabase.from('blog_posts').select('id,locale,status').eq('translation_group', group).then(({ data }) => {
      if (!cancelled) setSiblings((data as Sibling[]) || []);
    });
    return () => { cancelled = true; };
  }, [form.translation_group, postId]);

  const setTitle = (title: string) => setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }));

  const checks = useMemo(() => {
    const list: string[] = [];
    if (!form.title.trim()) list.push('Title is empty.');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) list.push('Slug may only contain lowercase letters, digits and hyphens.');
    if (!form.cover_url) list.push('No cover image.');
    if (form.cover_url && !form.cover_alt.trim()) list.push('Cover image has no alt text.');
    if (form.cover_url && coverWidth && coverWidth < MIN_COVER_WIDTH) list.push(`Cover photo is only ${coverWidth} px wide and will look blurry. Upload one at least ${MIN_COVER_WIDTH} px wide (2400 px is best).`);
    if (!form.short_answer.trim()) list.push('No short answer (the box at the top of the post).');
    if (form.meta_title.length > 60) list.push('Page title is longer than 60 characters.');
    if (form.meta_description.length > 155) list.push('Meta description is longer than 155 characters.');
    if (/bouncinn['’]?(den|dan)?\s+bilet\s+al/i.test(form.body)) list.push('Text says tickets can be bought on Bouncinn. Bouncinn does not sell tickets.');
    if (/promoter/i.test(form.body)) list.push('Text says "promoter"; use "PR".');
    const missingAlt = (form.body.match(/!\[\]\(/g) || []).length;
    if (missingAlt) list.push(`${missingAlt} image(s) in the text have no alt text.`);
    return list;
  }, [form, coverWidth]);

  const save = useCallback(async (nextStatus?: 'draft' | 'published') => {
    setError(''); setNotice('');
    const status = nextStatus || form.status;
    if (!form.title.trim() || !form.slug) { setError('Title and slug are required.'); return; }
    if (status === 'published' && checks.some((c) => c.startsWith('No cover') || c.startsWith('Slug') || c.includes('no alt'))) {
      setError('Fix the checklist items about the slug, cover image and alt text before publishing.');
      return;
    }
    setIsSaving(true);
    // Publishing moves the draft's images from the drafts bucket to the public one.
    let coverUrl = form.cover_url;
    let bodyText = form.body;
    let movedImages: string[] = [];
    if (status === 'published') {
      try {
        const promoted = await promoteDraftImages(form.cover_url, form.body);
        coverUrl = promoted.cover; bodyText = promoted.body; movedImages = promoted.moved;
      } catch (e) {
        setError((e as Error)?.message || 'Could not move the images.'); setIsSaving(false); return;
      }
    }
    const row = {
      locale: form.locale, slug: form.slug, status, category: form.category, title: form.title.trim(),
      excerpt: form.excerpt.trim() || null, short_answer: form.short_answer.trim() || null, body: bodyText,
      faq: form.faq.filter((f) => f.q.trim() && f.a.trim()), sources: form.sources.filter((s) => s.url.trim()),
      cover_url: coverUrl || null, cover_alt: form.cover_alt.trim() || null,
      meta_title: form.meta_title.trim() || null, meta_description: form.meta_description.trim() || null,
      geo_questions: form.geo_questions.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
      featured: form.featured, reading_minutes: form.reading_minutes ? Number(form.reading_minutes) : null,
      author_name: form.author_name.trim() || 'Bouncinn Ekibi',
      published_at: status === 'published' ? form.published_at : null,
      ...(form.translation_group ? { translation_group: form.translation_group } : {}),
    };
    try {
      if (row.featured) {
        await supabase.from('blog_posts').update({ featured: false }).eq('locale', row.locale).eq('featured', true).neq('id', postId || '00000000-0000-0000-0000-000000000000');
      }
      const query = postId
        ? supabase.from('blog_posts').update(row).eq('id', postId).select('id,status,published_at').single()
        : supabase.from('blog_posts').insert(row).select('id,status,published_at,translation_group').single();
      const { data, error: err } = await query;
      if (err) {
        if (err.code === '23505' && /group_locale/.test(err.message)) throw new Error('This post already has a version in that language. Open it from the language tabs.');
        throw new Error(err.code === '23505' ? 'Another post in this language already uses this slug.' : err.message);
      }
      setForm((f) => ({ ...f, status: data.status, published_at: data.published_at, cover_url: coverUrl, body: bodyText, translation_group: (data as { translation_group?: string }).translation_group || f.translation_group }));
      if (movedImages.length) await supabase.storage.from(DRAFT_BUCKET).remove(movedImages);
      if (status === 'published') setImportNotes(null);
      await revalidatePublicBlog();
      setNotice(status === 'published' ? 'Published. The post is live.' : nextStatus === 'draft' ? 'Unpublished. The post is a draft again.' : 'Saved.');
      if (!postId) { setPostId(data.id); router.replace(`/${currentLocale}/admin/blog/${data.id}`); }
    } catch (e) {
      setError((e as Error)?.message || 'Save failed.');
    } finally {
      setIsSaving(false);
    }
  }, [form, postId, checks, router, currentLocale]);

  const onCover = async (file?: File) => {
    if (!file) return;
    setUploading('cover'); setError('');
    try {
      const { url, sourceWidth } = await uploadImage(file, form.slug, 'cover', form.status === 'published' ? BUCKET : DRAFT_BUCKET);
      set('cover_url', url); setCoverWidth(Math.min(sourceWidth, 2400));
    }
    catch (e) { setError((e as Error)?.message || 'Upload failed.'); }
    finally { setUploading(null); if (coverInput.current) coverInput.current.value = ''; }
  };

  const onInline = async (file?: File) => {
    if (!file) return;
    setUploading('inline'); setError('');
    try {
      const { url } = await uploadImage(file, form.slug, 'inline', form.status === 'published' ? BUCKET : DRAFT_BUCKET);
      const el = bodyRef.current;
      const snippet = `\n\n![Describe what the image shows](${url} "Caption, optional")\n\n`;
      const pos = el ? el.selectionStart : form.body.length;
      set('body', form.body.slice(0, pos) + snippet + form.body.slice(pos));
      setNotice('Image added to the text. Replace “Describe what the image shows” with the alt text.');
    } catch (e) { setError((e as Error)?.message || 'Upload failed.'); }
    finally { setUploading(null); if (inlineInput.current) inlineInput.current.value = ''; }
  };

  const remove = async () => {
    if (!postId) return;
    const { error: err } = await supabase.from('blog_posts').delete().eq('id', postId);
    if (err) throw new Error(err.message);
    await revalidatePublicBlog();
    router.push(`/${currentLocale}/admin/blog`);
  };

  if (isLoading) {
    return <AdminLayout><div className="grid h-64 place-items-center"><Loader2 className="size-8 animate-spin text-live-red" /></div></AdminLayout>;
  }

  const publicUrl = localizedPath(form.locale, `/blog/${form.slug}`);

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <Link href={`/${currentLocale}/admin/blog`} className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white">
            <ArrowLeft className="size-3.5" /> Blog
          </Link>
          <h2 className="truncate text-2xl font-black tracking-tight sm:text-3xl">{form.title || 'New post'}</h2>
          <p className="mt-1 text-sm text-white/50">
            <span className={form.status === 'published' ? 'text-green-400' : 'text-yellow-300'}>{form.status === 'published' ? 'Published' : 'Draft'}</span>
            {form.slug && <> · {publicUrl}</>}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Language versions">
            {LANGUAGES.map((lang) => {
              const sibling = siblings.find((s) => s.locale === lang.code);
              const isCurrent = lang.code === form.locale;
              const base = 'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold';
              if (isCurrent) {
                return <span key={lang.code} className={`${base} border-white bg-white text-black`}>{lang.short}</span>;
              }
              if (sibling) {
                return (
                  <Link key={lang.code} href={`/${currentLocale}/admin/blog/${sibling.id}`} className={`${base} border-white/15 text-white/80 hover:border-white/40 hover:text-white`}>
                    {lang.short}
                    <span className={sibling.status === 'published' ? 'text-green-400' : 'text-yellow-300'}>●</span>
                  </Link>
                );
              }
              return postId ? (
                <Link key={lang.code} href={`/${currentLocale}/admin/blog/new?from=${postId}&locale=${lang.code}`} className={`${base} border-dashed border-white/25 text-white/60 hover:border-white/50 hover:text-white`}>
                  <Plus className="size-3" /> {lang.label} version
                </Link>
              ) : (
                <span key={lang.code} className={`${base} border-dashed border-white/10 text-white/30`} title="Save the post first">
                  <Plus className="size-3" /> {lang.label} version
                </span>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setPreview((p) => !p)} className="gap-2 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
            {preview ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {preview ? 'Edit' : 'Preview'}
          </Button>
          {form.status === 'published' && (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" className="gap-2 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4" /> View live</Button>
            </a>
          )}
          <Button onClick={() => save()} disabled={isSaving} variant="ghost" className="gap-2 border border-white/10 text-white hover:bg-white/10">
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
          </Button>
          {form.status === 'published' ? (
            <Button onClick={() => save('draft')} disabled={isSaving} variant="ghost" className="gap-2 border border-yellow-400/30 text-yellow-200 hover:bg-yellow-400/10">Unpublish</Button>
          ) : (
            <Button onClick={() => save('published')} disabled={isSaving} className="gap-2 bg-live-red text-white hover:bg-live-red/90"><Send className="size-4" /> Publish</Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="mb-4 flex gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-100">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" /><span>{notice}</span>
        </div>
      )}
      {importNotes && form.status === 'draft' && (
        <div className="mb-4 rounded-lg border border-yellow-400/30 bg-yellow-400/10 p-4 text-sm text-yellow-50">
          <p className="mb-2 flex items-center gap-2 font-bold"><AlertTriangle className="size-4 shrink-0" /> Notes from the blog agent: check before publishing</p>
          <p className="whitespace-pre-wrap leading-relaxed text-yellow-50/85">{importNotes}</p>
          <p className="mt-2 text-xs text-yellow-50/60">Add the cover and images, then publish. These notes are cleared when the post goes live.</p>
        </div>
      )}

      {preview ? (
        <div className="rounded-xl border border-white/10 bg-[#090909] p-6 md:p-10">
          <div lang={form.locale} className="mx-auto max-w-[680px] font-inter">
            <span className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] uppercase tracking-[0.1em]">{categoryLabel(form.category, form.locale)}</span>
            <h1 className="mt-4 text-[40px] font-extrabold leading-[1.05] tracking-[-0.045em]">{form.title}</h1>
            {form.excerpt && <p className="mt-4 text-[18px] leading-relaxed text-white/60">{form.excerpt}</p>}
            {form.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.cover_url} alt={form.cover_alt} className="mt-8 aspect-[16/9] w-full rounded-[20px] object-cover" />
            )}
            <div className="mt-8 text-[18px] leading-[1.75] text-white/[0.78]">
              {form.short_answer && (
                <div className="rounded-[20px] bg-[#FF3332]/10 p-6 ring-1 ring-[#FF3332]/35">
                  <small className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF3332]">Kısa cevap</small>
                  <p className="mt-2 text-white">{form.short_answer}</p>
                </div>
              )}
              <Markdown source={form.body} />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            {source && (
              <details open className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
                <summary className="cursor-pointer font-bold text-white">
                  Original ({source.locale.toUpperCase()}) to translate
                  <span className="ml-2 font-normal text-white/40">Cover, category and settings were copied. Translate the text, then write the alt text in this language.</span>
                </summary>
                <div className="mt-4 space-y-3 text-white/70">
                  {[
                    ['Title', source.title],
                    ['Summary', source.excerpt],
                    ['Short answer', source.short_answer],
                  ].filter(([, v]) => v).map(([label, value]) => (
                    <div key={label}>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-white/40">{label}</p>
                      <p className="mt-1 select-all whitespace-pre-wrap">{value}</p>
                    </div>
                  ))}
                  {source.body && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-white/40">Text</p>
                      <pre className="mt-1 max-h-72 select-all overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 font-mono text-xs leading-relaxed">{source.body}</pre>
                    </div>
                  )}
                  {source.faq.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-white/40">FAQ</p>
                      {source.faq.map((f) => <p key={f.q} className="mt-1"><b className="text-white/80">{f.q}</b> {f.a}</p>)}
                    </div>
                  )}
                </div>
              </details>
            )}

            <Section title="Content">
              <TextField label="Title (H1)" value={form.title} onChange={setTitle} required placeholder="İstanbul’da konsere ya da partiye tek gidenler için 7 yol" />
              <Field label="Summary" hint="One paragraph under the title and on the blog card.">
                <textarea value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} rows={2} className={textareaCls} />
              </Field>
              <Field label="Short answer" hint="2-3 sentences that answer the title's question on their own. Shown in the red box at the top; AI assistants quote this most.">
                <textarea value={form.short_answer} onChange={(e) => set('short_answer', e.target.value)} rows={3} className={textareaCls} />
              </Field>
              <Field label="Text" hint="Markdown. ## heading · ### subheading · - list · > quote · **bold** · [link](url) · :::tip Title … ::: for a tip box. Images: use “Add image”.">
                <div className="mb-2 flex flex-wrap gap-2">
                  <input ref={inlineInput} type="file" accept="image/*" className="hidden" onChange={(e) => onInline(e.target.files?.[0])} />
                  <Button type="button" variant="ghost" size="sm" disabled={uploading !== null} onClick={() => inlineInput.current?.click()} className="gap-1.5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
                    {uploading === 'inline' ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} Add image
                  </Button>
                  <span className="self-center text-xs text-white/40">Resized to max 2000 px wide, saved as WebP.</span>
                </div>
                <textarea ref={bodyRef} value={form.body} onChange={(e) => set('body', e.target.value)} rows={26} className={`${textareaCls} font-mono text-[13px] leading-relaxed`} />
              </Field>
            </Section>

            <Section title="FAQ">
              <p className="-mt-2 text-xs text-white/40">3 questions is enough. Shown at the end of the post and added to the page code as FAQ schema.</p>
              {form.faq.map((item, i) => (
                <div key={i} className="space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
                  <div className="flex gap-2">
                    <Input value={item.q} onChange={(e) => set('faq', form.faq.map((f, j) => (j === i ? { ...f, q: e.target.value } : f)))} placeholder="Question" className={inputCls} />
                    <Button type="button" variant="ghost" size="icon" onClick={() => set('faq', form.faq.filter((_, j) => j !== i))} className="shrink-0 text-white/50 hover:text-white"><X className="size-4" /></Button>
                  </div>
                  <textarea value={item.a} onChange={(e) => set('faq', form.faq.map((f, j) => (j === i ? { ...f, a: e.target.value } : f)))} rows={3} placeholder="Answer" className={textareaCls} />
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => set('faq', [...form.faq, { q: '', a: '' }])} className="gap-1.5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white"><Plus className="size-3.5" /> Add question</Button>
            </Section>

            <Section title="Sources">
              {form.sources.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={s.title} onChange={(e) => set('sources', form.sources.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Title" className={inputCls} />
                  <Input value={s.url} onChange={(e) => set('sources', form.sources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" className={inputCls} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => set('sources', form.sources.filter((_, j) => j !== i))} className="shrink-0 text-white/50 hover:text-white"><X className="size-4" /></Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => set('sources', [...form.sources, { title: '', url: '' }])} className="gap-1.5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white"><Plus className="size-3.5" /> Add source</Button>
            </Section>
          </div>

          <div className="space-y-6">
            <Section title="Before publishing">
              {checks.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-green-300"><CheckCircle2 className="size-4" /> Everything looks good.</p>
              ) : (
                <ul className="space-y-1.5 text-sm text-yellow-100/90">
                  {checks.map((c) => <li key={c} className="flex gap-2"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-yellow-300" />{c}</li>)}
                </ul>
              )}
            </Section>

            <Section title="Cover image">
              <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(e) => onCover(e.target.files?.[0])} />
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                disabled={uploading !== null}
                className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-white/20 bg-black/30 text-white/50 transition hover:border-white/40 hover:text-white"
              >
                {form.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.cover_url}
                    alt={form.cover_alt}
                    onLoad={(e) => setCoverWidth(e.currentTarget.naturalWidth)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : uploading === 'cover' ? (
                  <Loader2 className="size-6 animate-spin" />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-sm"><Upload className="size-5" /> Upload cover</span>
                )}
              </button>
              <p className="text-xs text-white/40">Use a photo at least 1600 px wide (2400 px is best); small photos look blurry on the site. It is centre-cropped to 16:9 and saved as WebP. Keep the subject in the middle; the card crops it to 16:10.</p>
              {form.cover_url && (
                <Button type="button" variant="ghost" size="sm" onClick={() => set('cover_url', '')} className="gap-1.5 text-white/60 hover:text-white"><Trash2 className="size-3.5" /> Remove cover</Button>
              )}
              <Field label="Alt text" required hint="One sentence on what the image shows, under 125 characters.">
                <Input value={form.cover_alt} onChange={(e) => set('cover_alt', e.target.value)} className={inputCls} />
              </Field>
            </Section>

            <Section title="Settings">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Language">
                  <select value={form.locale} onChange={(e) => set('locale', e.target.value as Form['locale'])} className={selectCls}>
                    {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                    {!LANGUAGES.some((l) => l.code === form.locale) && <option value={form.locale}>{form.locale.toUpperCase()}</option>}
                  </select>
                </Field>
                <Field label="Category">
                  <select value={form.category} onChange={(e) => set('category', e.target.value)} className={selectCls}>
                    {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c, 'tr')}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Slug (address)" required hint={`bouncinn.com${publicUrl}`}>
                <Input value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} className={`${inputCls} font-mono`} />
              </Field>
              <label className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
                <span><span className="block font-medium text-white">Featured</span><span className="block text-xs text-white/40">Large card at the top of the blog. One per language.</span></span>
                <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="size-4 accent-[#ff2d55]" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Author" value={form.author_name} onChange={(v) => set('author_name', v)} />
                <TextField label="Reading time (min)" type="number" value={form.reading_minutes} onChange={(v) => set('reading_minutes', v)} hint="Empty = automatic" />
              </div>
            </Section>

            <Section title="Search and AI">
              <Field label="Page title" hint="Browser tab and Google result. Empty = post title.">
                <Input value={form.meta_title} onChange={(e) => set('meta_title', e.target.value)} className={inputCls} />
                <Counter value={form.meta_title} max={60} />
              </Field>
              <Field label="Meta description" hint="Google result text. Empty = summary.">
                <textarea value={form.meta_description} onChange={(e) => set('meta_description', e.target.value)} rows={3} className={textareaCls} />
                <Counter value={form.meta_description} max={155} />
              </Field>
              <TextField label="GEO questions" value={form.geo_questions} onChange={(v) => set('geo_questions', v)} placeholder="A1, A4, E4" hint="Which GEO test questions this post answers. For tracking only." />
            </Section>

            {postId && (
              <Section title="Danger zone">
                <Button type="button" variant="ghost" onClick={() => setShowDelete(true)} className="gap-2 border border-red-500/30 text-red-300 hover:bg-red-500/10"><Trash2 className="size-4" /> Delete post</Button>
              </Section>
            )}
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={showDelete}
        title="Delete this post?"
        name={form.title}
        consequences={['The post disappears from the blog immediately.', 'Uploaded images stay in storage.']}
        onCancel={() => setShowDelete(false)}
        onConfirm={remove}
      />
    </AdminLayout>
  );
}
