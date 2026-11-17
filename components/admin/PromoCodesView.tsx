'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import {
  Loader2, AlertTriangle, Search, Plus, Ticket, X, Trash2, Save, Calendar, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Section, Field, TextField, LangTextField, LangText, jsonToLangText, langTextToJson, emptyLangText, inputCls, selectCls,
} from '@/components/admin/AdminFormFields';

interface PromoEvent {
  id: string;
  title: string;
  starts_at: string | null;
  ends_at: string | null;
  cover_photo: string | null;
  venue_name: string | null;
  status?: string | null;
}

interface PromoCode {
  id: string;
  code: string;
  title: unknown;
  description: unknown;
  discount: string | null;
  event_ids: string[];
  created_at: string;
  updated_at: string;
  events: PromoEvent[];
}

interface Draft {
  id: string | null;
  code: string;
  discount: string;
  title: LangText;
  description: LangText;
  events: PromoEvent[];
}

type Availability = 'active' | 'unused' | 'expired';

const isUpcoming = (e: PromoEvent) => {
  const end = e.ends_at || e.starts_at;
  return !!end && new Date(end).getTime() > Date.now();
};

function availability(p: PromoCode): Availability {
  if (!p.events.length) return 'unused';
  return p.events.some(isUpcoming) ? 'active' : 'expired';
}

const AVAIL_STYLE: Record<Availability, string> = {
  active: 'bg-green-500/20 text-green-400',
  unused: 'bg-white/10 text-white/50',
  expired: 'bg-yellow-500/20 text-yellow-400',
};

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const titleText = (t: unknown) => {
  const lt = jsonToLangText(t);
  return lt.en || lt.tr || lt.de || lt.nl || '';
};

export default function PromoCodesView() {
  const params = useParams();
  const currentLocale = (params.locale as string) || 'en';

  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | Availability>('all');

  const [draft, setDraft] = useState<Draft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editorError, setEditorError] = useState('');

  const [eventSearch, setEventSearch] = useState('');
  const [debouncedEventSearch] = useDebounce(eventSearch, 400);
  const [eventScope, setEventScope] = useState<'upcoming' | 'all'>('upcoming');
  const [eventResults, setEventResults] = useState<PromoEvent[]>([]);
  const [isSearchingEvents, setIsSearchingEvents] = useState(false);

  const fetchCodes = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('admin_list_promo_codes');
      if (err) throw err;
      setCodes((data as PromoCode[]) || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load promo codes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchCodes(); }, [fetchCodes]);

  // Which promo code each event currently belongs to (to warn before moving it).
  const eventOwner = useMemo(() => {
    const m = new Map<string, PromoCode>();
    codes.forEach((c) => c.event_ids.forEach((id) => m.set(id, c)));
    return m;
  }, [codes]);

  useEffect(() => {
    if (!draft) return;
    let cancelled = false;
    (async () => {
      setIsSearchingEvents(true);
      try {
        const p: Record<string, unknown> = {
          p_status: eventScope, p_sort_column: 'starts_at', p_sort_desc: eventScope === 'all', p_limit: 30, p_offset: 0,
        };
        if (debouncedEventSearch) p.p_search = debouncedEventSearch;
        const { data, error: err } = await supabase.rpc('get_admin_events', p);
        if (err) throw err;
        if (!cancelled) setEventResults(((data as any)?.events || []) as PromoEvent[]);
      } catch {
        if (!cancelled) setEventResults([]);
      } finally {
        if (!cancelled) setIsSearchingEvents(false);
      }
    })();
    return () => { cancelled = true; };
  }, [draft?.id, draft === null, debouncedEventSearch, eventScope]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return codes.filter((c) =>
      (filter === 'all' || availability(c) === filter) &&
      (!q || c.code.toLowerCase().includes(q) || titleText(c.title).toLowerCase().includes(q) ||
        c.events.some((e) => e.title?.toLowerCase().includes(q)))
    );
  }, [codes, search, filter]);

  const counts = useMemo(() => {
    const c = { active: 0, unused: 0, expired: 0 };
    codes.forEach((p) => { c[availability(p)]++; });
    return c;
  }, [codes]);

  const openNew = () => {
    setDraft({ id: null, code: '', discount: '', title: emptyLangText(), description: emptyLangText(), events: [] });
    setEditorError(''); setSaved(false); setEventSearch('');
  };

  const openEdit = (p: PromoCode) => {
    setDraft({
      id: p.id, code: p.code, discount: p.discount || '',
      title: jsonToLangText(p.title), description: jsonToLangText(p.description, 'desc_'),
      events: p.events,
    });
    setEditorError(''); setSaved(false); setEventSearch('');
  };

  const addEvent = (e: PromoEvent) => {
    if (!draft || draft.events.some((x) => x.id === e.id)) return;
    const owner = eventOwner.get(e.id);
    if (owner && owner.id !== draft.id &&
        !confirm(`"${e.title}" already uses promo code ${owner.code}. Move it to this code?`)) return;
    setDraft({ ...draft, events: [e, ...draft.events] });
  };

  const removeEvent = (id: string) => draft && setDraft({ ...draft, events: draft.events.filter((e) => e.id !== id) });

  const save = async () => {
    if (!draft) return;
    setEditorError('');
    if (!draft.code.trim()) { setEditorError('Code is required.'); return; }
    setIsSaving(true);
    try {
      const { data: id, error: err } = await supabase.rpc('admin_save_promo_code', {
        p_id: draft.id,
        p_code: draft.code.trim(),
        p_title: langTextToJson(draft.title),
        p_description: langTextToJson(draft.description),
        p_discount: draft.discount.trim() || null,
        p_event_ids: draft.events.map((e) => e.id),
      });
      if (err) throw err;
      setDraft({ ...draft, id: id as string });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      fetchCodes();
    } catch (err: any) {
      setEditorError(err.message || 'Failed to save promo code.');
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async () => {
    if (!draft?.id) return;
    if (!confirm(`Delete promo code ${draft.code}? It will be removed from ${draft.events.length} event(s). This cannot be undone.`)) return;
    setIsSaving(true);
    try {
      const { error: err } = await supabase.rpc('admin_delete_promo_code', { p_id: draft.id });
      if (err) throw err;
      setDraft(null);
      fetchCodes();
    } catch (err: any) {
      setEditorError(err.message || 'Failed to delete promo code.');
    } finally {
      setIsSaving(false);
    }
  };

  const draftEventIds = new Set(draft?.events.map((e) => e.id));

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Promo Codes</h2>
          <p className="mt-1 text-sm text-white/60">
            {codes.length} codes · <span className="text-green-400">{counts.active} active</span> · {counts.unused} unused · {counts.expired} expired
          </p>
        </div>
        <Button onClick={openNew} className="bg-live-red hover:bg-live-red/90 text-white gap-2">
          <Plus className="size-4" /> New Promo Code
        </Button>
      </div>

      {error && (
        <div className="mb-6 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
        </div>
      )}

      <div className="mb-6 rounded-xl border border-white/10 bg-[#111114] p-4 lg:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-white/40" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Code, title or event..."
                className="h-10 w-full pl-9 bg-black/40 border-white/10 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Show</label>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className={selectCls}>
              <option value="all">All codes</option>
              <option value="active">Active (has upcoming events)</option>
              <option value="unused">Unused (no events)</option>
              <option value="expired">Expired (only past events)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111114] overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white/80">
            <thead className="bg-white/5 text-xs uppercase text-white/60 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider">Code</th>
                <th className="px-6 py-4 font-bold tracking-wider">Discount</th>
                <th className="px-6 py-4 font-bold tracking-wider">Status</th>
                <th className="px-6 py-4 font-bold tracking-wider">Events</th>
                <th className="px-6 py-4 font-bold tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={5} className="h-64 text-center"><Loader2 className="mx-auto size-8 animate-spin text-live-red" /></td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={5} className="h-64 text-center text-white/40">
                  <Ticket className="mx-auto mb-3 size-8 opacity-20" /><p>No promo codes found.</p>
                </td></tr>
              ) : visible.map((p) => {
                const a = availability(p);
                const upcoming = p.events.filter(isUpcoming).length;
                return (
                  <tr key={p.id} className="hover:bg-white/5 cursor-pointer align-top" onClick={() => openEdit(p)}>
                    <td className="px-6 py-4">
                      <div className="font-mono font-bold text-white">{p.code}</div>
                      <div className="text-xs text-white/50 max-w-[260px] truncate">{titleText(p.title) || '—'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{p.discount ? `${p.discount}%` : <span className="text-white/30">—</span>}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${AVAIL_STYLE[a]}`}>{a}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-white"><strong>{p.events.length}</strong> <span className="text-white/50">({upcoming} upcoming)</span></div>
                      <div className="text-xs text-white/40 max-w-[320px] truncate">{p.events.slice(0, 3).map((e) => e.title).join(', ')}{p.events.length > 3 ? '…' : ''}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm">Manage</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor drawer */}
      {draft && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => !isSaving && setDraft(null)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative h-full w-full max-w-3xl overflow-y-auto border-l border-white/10 bg-[#0b0b0d] p-6 space-y-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-black">{draft.id ? `Promo code ${draft.code}` : 'New promo code'}</h3>
              <div className="flex items-center gap-2">
                {draft.id && (
                  <Button variant="outline" onClick={remove} disabled={isSaving} className="border-red-500/30 text-red-300 hover:bg-red-500/10 gap-2">
                    <Trash2 className="size-4" /> Delete
                  </Button>
                )}
                <Button onClick={save} disabled={isSaving} className="bg-live-red hover:bg-live-red/90 text-white gap-2">
                  {saved ? <CheckCircle2 className="size-4" /> : isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  {saved ? 'Saved' : 'Save'}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setDraft(null)} className="text-white/50 hover:text-white"><X className="size-5" /></Button>
              </div>
            </div>

            {editorError && (
              <div className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-100">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{editorError}</span>
              </div>
            )}

            <Section title="Code">
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Code" required value={draft.code} onChange={(v) => setDraft({ ...draft, code: v.toUpperCase() })} placeholder="BOUNCINN" />
                <TextField label="Discount (%)" type="number" value={draft.discount}
                  onChange={(v) => setDraft({ ...draft, discount: v.replace(/[^\d.]/g, '') })}
                  placeholder="e.g. 10" hint="Number only, without %" />
              </div>
              <LangTextField label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
              <LangTextField label="Description" multiline rows={2} value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })}
                hint="Shown on the event page next to the code" />
            </Section>

            <Section title={`Attached events (${draft.events.length})`}>
              {draft.events.length === 0 ? (
                <p className="text-sm text-white/40">No events yet. Add some below.</p>
              ) : (
                <div className="divide-y divide-white/5 rounded-lg border border-white/10">
                  {draft.events.map((e) => (
                    <div key={e.id} className="flex items-center gap-3 p-3">
                      <div className="size-10 shrink-0 overflow-hidden rounded bg-white/10">
                        {e.cover_photo ? <img src={e.cover_photo} alt="" className="h-full w-full object-cover" /> : <Calendar className="m-2.5 size-5 text-white/30" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link href={`/${currentLocale}/admin/events/${e.id}`} target="_blank" className="block truncate font-bold text-white hover:underline">{e.title}</Link>
                        <div className="truncate text-xs text-white/50">
                          {fmtDate(e.starts_at)}{e.venue_name ? ` · ${e.venue_name}` : ''}
                          {!isUpcoming(e) && <span className="ml-2 text-yellow-400">past</span>}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => removeEvent(e.id)} className="text-white/60 hover:text-red-300">Remove</Button>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-white/40">Changes to attached events are saved when you press Save.</p>
            </Section>

            <Section title="Add events">
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-white/40" />
                  <Input value={eventSearch} onChange={(e) => setEventSearch(e.target.value)} placeholder="Search events..." className={`${inputCls} pl-9`} />
                </div>
                <select value={eventScope} onChange={(e) => setEventScope(e.target.value as 'upcoming' | 'all')} className={`${selectCls} w-36`}>
                  <option value="upcoming">Upcoming</option>
                  <option value="all">All events</option>
                </select>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-white/5 rounded-lg border border-white/10">
                {isSearchingEvents ? (
                  <div className="py-8 text-center"><Loader2 className="mx-auto size-6 animate-spin text-live-red" /></div>
                ) : eventResults.length === 0 ? (
                  <p className="py-8 text-center text-sm text-white/40">No events found.</p>
                ) : eventResults.map((e) => {
                  const attached = draftEventIds.has(e.id);
                  const owner = eventOwner.get(e.id);
                  return (
                    <div key={e.id} className="flex items-center gap-3 p-3">
                      <div className="size-10 shrink-0 overflow-hidden rounded bg-white/10">
                        {e.cover_photo ? <img src={e.cover_photo} alt="" className="h-full w-full object-cover" /> : <Calendar className="m-2.5 size-5 text-white/30" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold text-white">{e.title}</div>
                        <div className="truncate text-xs text-white/50">
                          {fmtDate(e.starts_at)}{e.venue_name ? ` · ${e.venue_name}` : ''}
                          {owner && owner.id !== draft.id && <span className="ml-2 text-yellow-400">uses {owner.code}</span>}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" disabled={attached} onClick={() => addEvent(e)} className="border-white/10 gap-1">
                        {attached ? 'Added' : <><Plus className="size-3" /> Add</>}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Section>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
