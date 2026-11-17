'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, AlertTriangle, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmDeleteDialog from '@/components/admin/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import {
  Section, Field, TextField, TextArea, Toggle, selectCls, LangTextField, LangText, jsonToLangText, langTextToJson, inputCls, numOrNull,
} from '@/components/admin/AdminFormFields';
import defaultGuestPolicy from '@/lib/defaultGuestPolicy.json';

const defaultPolicy = (): LangText => jsonToLangText(defaultGuestPolicy);

const VENUE_TYPES = ['bar', 'nightclub', 'beachclub', 'hall', 'rooftop', 'restaurant', 'pub', 'cafe', 'other'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
type Day = typeof DAYS[number];
type Hours = Record<Day, { open: string; close: string; closed: boolean }>;

const emptyHours = (): Hours =>
  Object.fromEntries(DAYS.map((d) => [d, { open: '', close: '', closed: false }])) as Hours;

const EMPTY = {
  name: '', description: '', show_about: false, cover_photo: '',
  venue_type: '', address: '', latitude: '', longitude: '',
  company_id: '',
  prefers_groups: false, is_guest_open: false, policy_version: '1',
  status: 'active', importance: '0', source_importance: '0', source: 'admin', source_slug: '',
};
type Form = typeof EMPTY;

/** Add Venue (no venueId) or Edit Venue (venueId) — same form, every field. */
export default function VenueCreateView({ venueId }: { venueId?: string } = {}) {
  const params = useParams();
  const router = useRouter();
  const currentLocale = (params.locale as string) || 'en';
  const isEdit = !!venueId;

  const [form, setForm] = useState<Form>(EMPTY);
  const [hours, setHours] = useState<Hours>(emptyHours);
  const [policy, setPolicy] = useState<LangText>(defaultPolicy);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [error, setError] = useState('');

  // Edit mode: load the full venue row.
  useEffect(() => {
    if (!venueId) return;
    (async () => {
      setIsLoading(true);
      setError('');
      try {
        const { data, error: err } = await supabase.rpc('admin_get_row', { p_table: 'venues', p_id: venueId });
        if (err) throw err;
        const v = data as Record<string, any>;
        const str = (x: unknown) => (x == null ? '' : String(x));
        const parseJson = (x: unknown) => {
          if (typeof x === 'string') { try { return JSON.parse(x); } catch { return x; } }
          return x;
        };
        setForm({
          name: str(v.name), description: str(v.description), show_about: !!v.show_about, cover_photo: str(v.cover_photo),
          venue_type: str(v.venue_type), address: str(v.address), latitude: str(v.latitude), longitude: str(v.longitude),
          company_id: str(v.company_id),
          prefers_groups: !!v.prefers_groups, is_guest_open: !!v.is_guest_open, policy_version: str(v.policy_version ?? 1),
          status: str(v.status || 'active'), importance: str(v.importance ?? 0),
          source_importance: str(v.source_importance ?? 0), source: str(v.source), source_slug: str(v.source_slug),
        });
        const oh = (parseJson(v.opening_hours) || {}) as Record<string, any>;
        const h = emptyHours();
        DAYS.forEach((d) => {
          const x = oh[d];
          if (x && typeof x === 'object') h[d] = { open: str(x.open), close: str(x.close), closed: !!x.closed };
        });
        setHours(h);
        const pol = parseJson(v.policy);
        setPolicy(pol && typeof pol === 'object' && Object.keys(pol).length ? jsonToLangText(pol) : defaultPolicy());
      } catch (err: any) {
        setError(err.message || 'Failed to load venue.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [venueId]);

  const [showDelete, setShowDelete] = useState(false);

  // Throws on failure so the dialog can show the error.
  const handleDelete = async () => {
    if (!venueId) return;
    const { error: err } = await supabase.rpc('admin_delete_row', { p_table: 'venues', p_id: venueId });
    if (err) throw err;
    router.push(`/${currentLocale}/admin/venues`);
  };

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((p) => ({ ...p, [k]: v }));
  const setDay = (d: Day, patch: Partial<Hours[Day]>) => setHours((p) => ({ ...p, [d]: { ...p[d], ...patch } }));

  const buildHours = (): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    DAYS.forEach((d) => {
      const h = hours[d];
      if (h.closed) out[d] = { closed: true };
      else if (h.open || h.close) out[d] = { open: h.open, close: h.close };
    });
    return out;
  };

  const handleCreate = async () => {
    setError('');
    try {
      if (!form.name.trim()) throw new Error('Name is required.');
      const data: Record<string, unknown> = {
        name: form.name.trim(),
        description: form.description || null,
        show_about: form.show_about,
        cover_photo: form.cover_photo.trim(), // '' not null: the app shows a placeholder image for null
        venue_type: form.venue_type || null,
        address: form.address || null,
        latitude: numOrNull(form.latitude),
        longitude: numOrNull(form.longitude),
        company_id: form.company_id || null,
        opening_hours: buildHours(),
        prefers_groups: form.prefers_groups,
        is_guest_open: form.is_guest_open,
        policy: langTextToJson(policy),
        policy_version: numOrNull(form.policy_version) ?? 1,
        status: form.status,
        importance: numOrNull(form.importance) ?? 0,
        source_importance: numOrNull(form.source_importance) ?? 0,
        source: form.source || null,
        source_slug: form.source_slug || null,
      };

      setIsSaving(true);
      if (isEdit) {
        const { error: rpcErr } = await supabase.rpc('admin_update_row', { p_table: 'venues', p_id: venueId, p_data: data });
        if (rpcErr) throw rpcErr;
        router.push(`/${currentLocale}/admin/venues/${venueId}`);
      } else {
        const { data: id, error: rpcErr } = await supabase.rpc('admin_create_venue', { p_data: data });
        if (rpcErr) throw rpcErr;
        router.push(`/${currentLocale}/admin/venues/${id}`);
      }
    } catch (err: any) {
      setError(err.message || (isEdit ? 'Failed to save venue.' : 'Failed to create venue.'));
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><Loader2 className="size-8 animate-spin text-live-red" /></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={isEdit ? `/${currentLocale}/admin/venues/${venueId}` : `/${currentLocale}/admin/venues`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors">
            <ArrowLeft className="size-5 text-white" />
          </Link>
          <div>
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{isEdit ? 'Edit Venue' : 'Add Venue'}</h2>
            {isEdit && <p className="mt-1 text-sm text-white/60">{form.name}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isEdit && (
            <Button variant="outline" onClick={() => setShowDelete(true)} disabled={isSaving}
              className="border-red-500/30 text-red-300 hover:bg-red-500/10 gap-2">
              <Trash2 className="size-4" /> Delete
            </Button>
          )}
          <Button onClick={handleCreate} disabled={isSaving} className="bg-live-red hover:bg-live-red/90 text-white gap-2">
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : isEdit ? <Save className="size-4" /> : <Plus className="size-4" />}
            {isEdit ? 'Save Changes' : 'Create Venue'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section title="Basics">
            <TextField label="Name" required value={form.name} onChange={(v) => set('name', v)} />
            <Field label="Venue type">
              <select value={form.venue_type} onChange={(e) => set('venue_type', e.target.value)} className={`${selectCls} capitalize`}>
                <option value="">— Not set —</option>
                {VENUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <TextArea label="Description" value={form.description} onChange={(v) => set('description', v)} rows={6} />
            <Toggle label="Show about" hint="Show the description on the venue page" value={form.show_about} onChange={(v) => set('show_about', v)} />
            <TextField label="Cover photo URL" value={form.cover_photo} onChange={(v) => set('cover_photo', v)} placeholder="https://..." />
            {form.cover_photo && <img src={form.cover_photo} alt="" className="max-h-48 rounded-lg object-cover" />}
          </Section>

          <Section title="Location">
            <TextField label="Address" value={form.address} onChange={(v) => set('address', v)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Latitude" type="number" step="any" value={form.latitude} onChange={(v) => set('latitude', v)} />
              <TextField label="Longitude" type="number" step="any" value={form.longitude} onChange={(v) => set('longitude', v)} />
            </div>
            <TextField label="Company ID" value={form.company_id} onChange={(v) => set('company_id', v)} placeholder="uuid (optional)" />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Opening hours">
              <div className="space-y-2">
                {DAYS.map((d) => (
                  <div key={d} className="grid grid-cols-[90px_1fr_1fr_auto] items-center gap-2">
                    <span className="text-xs font-bold uppercase text-white/60">{d.slice(0, 3)}</span>
                    <Input type="time" value={hours[d].open} disabled={hours[d].closed} onChange={(e) => setDay(d, { open: e.target.value })} className={inputCls} />
                    <Input type="time" value={hours[d].close} disabled={hours[d].closed} onChange={(e) => setDay(d, { close: e.target.value })} className={inputCls} />
                    <label className="flex items-center gap-1 text-xs text-white/50">
                      <input type="checkbox" checked={hours[d].closed} onChange={(e) => setDay(d, { closed: e.target.checked })} className="accent-[#ff2d55]" />
                      Closed
                    </label>
                  </div>
                ))}
                <p className="text-xs text-white/40">Leave a day empty to not set it.</p>
              </div>
          </Section>

          <Section title="Guests & policy">
            <Toggle label="Guest list open" value={form.is_guest_open} onChange={(v) => set('is_guest_open', v)} />
            <Toggle label="Prefers groups" value={form.prefers_groups} onChange={(v) => set('prefers_groups', v)} />
            <LangTextField label="Guest policy" multiline rows={6} value={policy} onChange={setPolicy}
              hint="Rules shown before a guest request. Prefilled with the default Bouncinn policy; leave a language empty to skip it." />
            {JSON.stringify(policy) !== JSON.stringify(defaultPolicy()) && (
              <button type="button" onClick={() => setPolicy(defaultPolicy())} className="text-xs text-live-red hover:underline">Reset to default policy</button>
            )}
            <TextField label="Policy version" type="number" value={form.policy_version} onChange={(v) => set('policy_version', v)} />
          </Section>

          <Section title="Visibility & ranking">
            <Field label="Status">
              <select value={form.status} onChange={(e) => set('status', e.target.value)} className={selectCls}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Importance" type="number" value={form.importance} onChange={(v) => set('importance', v)} />
              <TextField label="Source importance" type="number" value={form.source_importance} onChange={(v) => set('source_importance', v)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Source" value={form.source} onChange={(v) => set('source', v)} hint="Default: admin" />
              <TextField label="Source slug" value={form.source_slug} onChange={(v) => set('source_slug', v)} />
            </div>
          </Section>
        </div>
      </div>
      <ConfirmDeleteDialog
        open={showDelete}
        title="Delete venue"
        name={form.name || 'This venue'}
        consequences={['Also deletes its guest list requests, check-in history, favorites, subscriptions, views, tags and promotions.', 'Events at this venue stay, without a venue.']}
        onCancel={() => setShowDelete(false)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
