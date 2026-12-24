'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, CloudDownload, ExternalLink, FileText, Loader2, Plus, Search } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { selectCls } from '@/components/admin/AdminFormFields';
import { supabase } from '@/lib/supabase';
import { localizedPath } from '@/lib/site';

type Row = {
  id: string;
  locale: string;
  translation_group: string | null;
  slug: string;
  status: 'draft' | 'published';
  category: string;
  title: string;
  cover_url: string | null;
  featured: boolean;
  published_at: string | null;
  updated_at: string;
};

function fmt(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' }).format(new Date(value));
}

export default function BlogListView() {
  const params = useParams();
  const currentLocale = (params.locale as string) || 'en';
  const [rows, setRows] = useState<Row[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'draft' | 'published'>('all');
  const [lang, setLang] = useState<'all' | 'tr' | 'en' | 'de'>('all');
  const [reloadKey, setReloadKey] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState('');

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('blog_posts')
      .select('id,locale,slug,status,category,title,cover_url,featured,published_at,updated_at,translation_group')
      .order('updated_at', { ascending: false })
      .limit(500)
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) setError(err.message.includes('blog_posts') ? 'The blog table is missing. Run scripts/blog-schema.sql in Supabase first.' : err.message);
        setRows((data as Row[]) || []);
        setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey]);

  // Brings the blog agent's new drafts from the Drive folder in as drafts (the site also does this once a day).
  const importFromDrive = async () => {
    setIsImporting(true);
    setImportResult('');
    setError('');
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/api/blog/import-drive', { method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token || ''}` } });
      const body = (await res.json()) as { ok: boolean; error?: string; imported?: Array<{ file: string }>; skipped?: Array<{ file: string; reason: string }> };
      if (!body.ok) throw new Error(body.error || `Import failed (${res.status})`);
      const n = body.imported?.length || 0;
      const skipped = body.skipped || [];
      setImportResult(`${n === 0 ? 'No new drafts in Drive' : `${n} draft${n === 1 ? '' : 's'} imported (TR + EN)`}${skipped.length ? ` · skipped: ${skipped.map((s) => `${s.file} (${s.reason})`).join(', ')}` : ''}`);
      if (n) setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    return rows.filter((r) =>
      (status === 'all' || r.status === status) &&
      (lang === 'all' || r.locale === lang) &&
      (!q || r.title.toLocaleLowerCase('tr').includes(q) || r.slug.includes(q)));
  }, [rows, search, status, lang]);

  const published = rows.filter((r) => r.status === 'published').length;

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Blog</h2>
          <p className="mt-1 text-sm text-white/60">{published} published · {rows.length - published} drafts</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={importFromDrive} disabled={isImporting} className="gap-2 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
            {isImporting ? <Loader2 className="size-4 animate-spin" /> : <CloudDownload className="size-4" />} Import from Drive
          </Button>
          <Link href={`/${currentLocale}/admin/blog/new`}>
            <Button className="gap-2 bg-live-red text-white hover:bg-live-red/90"><Plus className="size-4" /> New post</Button>
          </Link>
        </div>
      </div>

      {importResult && (
        <div className="mb-6 flex gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-100">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" /><span>{importResult}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
        </div>
      )}

      <div className="mb-6 grid items-end gap-4 rounded-xl border border-white/10 bg-[#111114] p-4 sm:grid-cols-2 lg:grid-cols-4 lg:p-6">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title or slug..." className="h-10 w-full border-white/10 bg-black/40 pl-9 text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={selectCls}>
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Language</label>
          <select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} className={selectCls}>
            <option value="all">All</option>
            <option value="tr">Turkish</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white/80">
            <thead className="border-b border-white/10 bg-white/5 text-xs uppercase text-white/60">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider">Post</th>
                <th className="whitespace-nowrap px-6 py-4 font-bold tracking-wider">Status</th>
                <th className="whitespace-nowrap px-6 py-4 font-bold tracking-wider">Lang</th>
                <th className="whitespace-nowrap px-6 py-4 font-bold tracking-wider">Published</th>
                <th className="whitespace-nowrap px-6 py-4 font-bold tracking-wider">Updated</th>
                <th className="px-6 py-4 text-right font-bold tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="h-48 text-center"><Loader2 className="mx-auto size-7 animate-spin text-live-red" /></td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={6} className="h-48 text-center text-white/40">
                  <FileText className="mx-auto mb-3 size-8 opacity-20" />
                  <p>No posts yet.</p>
                </td></tr>
              ) : (
                visible.map((r) => (
                  <tr key={r.id} className="group transition-colors hover:bg-white/5">
                    <td className="px-6 py-4">
                      <Link href={`/${currentLocale}/admin/blog/${r.id}`} className="flex items-center gap-3">
                        <span className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/10">
                          {r.cover_url
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={r.cover_url} alt="" className="h-full w-full object-cover" />
                            : <FileText className="size-4 text-white/40" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-[420px] truncate font-bold text-white">{r.title || 'Untitled'}{r.featured && <span className="ml-2 text-[10px] font-bold uppercase text-live-red">Featured</span>}</span>
                          <span className="block max-w-[420px] truncate text-xs text-white/45">/{r.slug} · {r.category}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${r.status === 'published' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/15 text-yellow-300'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 uppercase text-white/60">
                      {r.locale}
                      {rows
                        .filter((o) => o.id !== r.id && o.translation_group && o.translation_group === r.translation_group)
                        .map((o) => (
                          <span key={o.id} title="Also written in this language" className="ml-1.5 rounded border border-white/15 px-1 text-[10px] text-white/45">+{o.locale}</span>
                        ))}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-white/60">{fmt(r.published_at)}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-white/60">{fmt(r.updated_at)}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        {r.status === 'published' && (
                          <a href={localizedPath(r.locale, `/blog/${r.slug}`)} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="sm" className="gap-1.5 text-white/60 hover:text-white"><ExternalLink className="size-3.5" /> View</Button>
                          </a>
                        )}
                        <Link href={`/${currentLocale}/admin/blog/${r.id}`}>
                          <Button variant="ghost" size="sm" className="text-white/80 hover:text-white">Edit</Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
