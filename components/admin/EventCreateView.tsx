'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, AlertTriangle, Plus, X, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmDeleteDialog from '@/components/admin/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import DateTimePicker, { addHours, nextMorning, toLocalValue } from '@/components/admin/DateTimePicker';
import {
  Section, Field, TextField, TextArea, Toggle, selectCls, inputCls, LangTextField, LangText, jsonToLangText, langTextToJson, emptyLangText, numOrNull,
} from '@/components/admin/AdminFormFields';
import defaultGuestPolicy from '@/lib/defaultGuestPolicy.json';

const defaultPolicy = (): LangText => jsonToLangText(defaultGuestPolicy);

interface VenueOption { id: string; name: string; address: string | null; latitude: number | null; longitude: number | null }
interface PromoOption { id: string; code: string; discount: string | null; title: unknown; description: unknown }
interface ArtistRow { name: string; soundcloud: string }
interface OrgOption { id: string; name: string; slug: string; logo_url: string | null }

const EMPTY = {
  title: '', about: '', show_about: false, cover_photo: '',
  starts_at: '', ends_at: '',
  venue_id: '', address: '', latitude: '', longitude: '',
  organization_id: '', promoter_name: '', promoter_slug: '', promoter_logo: '',
  company_id: '',
  ticket_url: '', capacity: '', promo_code: '', promo_id: '',
  prefers_groups: false, is_guest_open: false, policy_version: '1',
  status: 'active', importance: '0', source_importance: '0', source: 'admin', source_slug: '',
};
type Form = typeof EMPTY;

/** Add Event (no eventId) or Edit Event (eventId) — same form, every field. */
export default function EventCreateView({ eventId }: { eventId?: string } = {}) {
  const params = useParams();
  const router = useRouter();
  const currentLocale = (params.locale as string) || 'en';
  const isEdit = !!eventId;

  const [form, setForm] = useState<Form>(EMPTY);
  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [artists, setArtists] = useState<ArtistRow[]>([{ name: '', soundcloud: '' }]);
  const [promoDesc, setPromoDesc] = useState<LangText>(emptyLangText);
  const [promos, setPromos] = useState<PromoOption[]>([]);
  const [policy, setPolicy] = useState<LangText>(defaultPolicy);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [error, setError] = useState('');

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const [v, o, pc] = await Promise.all([
        supabase.from('venues').select('id, name, address, latitude, longitude').order('name'),
        supabase.from('organizations').select('id, name, slug, logo_url').neq('status', 'deleted').order('name'),
        supabase.from('promo_codes').select('id, code, discount, title, description').order('code'),
      ]);
      if (pc.data) setPromos(pc.data as PromoOption[]);
      if (v.data) setVenues(v.data as VenueOption[]);
      if (o.data) setOrgs(o.data as OrgOption[]);
    })();
  }, []);

  // Edit mode: load the full event row.
  useEffect(() => {
    if (!eventId) return;
    (async () => {
      setIsLoading(true);
      setError('');
      try {
        const { data, error: err } = await supabase.rpc('admin_get_row', { p_table: 'events', p_id: eventId });
        if (err) throw err;
        const e = data as Record<string, any>;
        const str = (v: unknown) => (v == null ? '' : String(v));
        const parseJson = (v: unknown) => {
          if (typeof v === 'string') { try { return JSON.parse(v); } catch { return v; } }
          return v;
        };
        setForm({
          title: str(e.title), about: str(e.about), show_about: !!e.show_about, cover_photo: str(e.cover_photo),
          starts_at: toLocalValue(e.starts_at), ends_at: toLocalValue(e.ends_at),
          venue_id: str(e.venue_id), address: str(e.address), latitude: str(e.latitude), longitude: str(e.longitude),
          organization_id: str(e.organization_id), promoter_name: str(e.promoter_name),
          promoter_slug: str(e.promoter_slug), promoter_logo: str(e.promoter_logo),
          company_id: str(e.company_id),
          ticket_url: str(e.ticket_url), capacity: str(e.capacity),
          promo_code: str(e.promo_code), promo_id: str(e.promo_id),
          prefers_groups: !!e.prefers_groups, is_guest_open: !!e.is_guest_open,
          policy_version: str(e.policy_version ?? 1),
          status: str(e.status || 'active'), importance: str(e.importance ?? 0),
          source_importance: str(e.source_importance ?? 0), source: str(e.source), source_slug: str(e.source_slug),
        });
        const sc = (parseJson(e.soundcloud_artist_profiles) || {}) as Record<string, string>;
        const names: string[] = Array.isArray(e.artist_names) ? e.artist_names : [];
        const rows = names.map((n) => ({ name: n, soundcloud: sc[n] || '' }));
        Object.keys(sc).forEach((n) => { if (!names.includes(n)) rows.push({ name: n, soundcloud: sc[n] }); });
        setArtists(rows.length ? rows : [{ name: '', soundcloud: '' }]);
        setPromoDesc(jsonToLangText(parseJson(e.promo_code_desc), 'desc_'));
        const pol = parseJson(e.policy);
        setPolicy(pol && typeof pol === 'object' && Object.keys(pol).length ? jsonToLangText(pol) : defaultPolicy());
      } catch (err: any) {
        setError(err.message || 'Failed to load event.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [eventId]);

  const [showDelete, setShowDelete] = useState(false);

  // Throws on failure so the dialog can show the error.
  const handleDelete = async () => {
    if (!eventId) return;
    const { error: err } = await supabase.rpc('admin_delete_row', { p_table: 'events', p_id: eventId });
    if (err) throw err;
    router.push(`/${currentLocale}/admin/events`);
  };

  const pickVenue = (id: string) => {
    const v = venues.find((x) => x.id === id);
    setForm((p) => ({
      ...p,
      venue_id: id,
      address: v?.address ?? p.address,
      latitude: v?.latitude != null ? String(v.latitude) : p.latitude,
      longitude: v?.longitude != null ? String(v.longitude) : p.longitude,
    }));
  };

  const pickOrg = (id: string) => {
    const o = orgs.find((x) => x.id === id);
    setForm((p) => ({
      ...p,
      organization_id: id,
      promoter_name: o?.name ?? '',
      promoter_slug: o?.slug ?? '',
      promoter_logo: o?.logo_url ?? '',
    }));
  };

  const handleCreate = async () => {
    setError('');
    try {
      if (!form.title.trim()) throw new Error('Title is required.');
      if (!form.starts_at) throw new Error('Start time is required.');
      if (form.ends_at && new Date(form.ends_at) < new Date(form.starts_at)) throw new Error('End time is before start time.');

      const iso = (v: string) => (v ? new Date(v).toISOString() : null);
      const selectedPromo = promos.find((p) => p.id === form.promo_id);
      const data: Record<string, unknown> = {
        title: form.title.trim(),
        about: form.about || null,
        show_about: form.show_about,
        cover_photo: form.cover_photo.trim(), // '' not null: the app shows a placeholder image for null
        starts_at: iso(form.starts_at),
        ends_at: iso(form.ends_at),
        venue_id: form.venue_id || null,
        address: form.address || null,
        latitude: numOrNull(form.latitude),
        longitude: numOrNull(form.longitude),
        organization_id: form.organization_id || null,
        promoter_name: form.promoter_name || null,
        promoter_slug: form.promoter_slug || null,
        promoter_logo: form.promoter_logo || null,
        company_id: form.company_id || null,
        artist_names: artists.map((a) => a.name.trim()).filter(Boolean),
        soundcloud_artist_profiles: Object.fromEntries(
          artists.filter((a) => a.name.trim() && a.soundcloud.trim()).map((a) => [a.name.trim(), a.soundcloud.trim()])
        ),
        ticket_url: form.ticket_url || null,
        capacity: numOrNull(form.capacity),
        promo_id: form.promo_id || null,
        promo_code: selectedPromo ? selectedPromo.code : form.promo_code.trim() || null,
        promo_code_desc: selectedPromo
          ? langTextToJson(jsonToLangText(selectedPromo.description, 'desc_'), 'desc_')
          : form.promo_code.trim() ? langTextToJson(promoDesc, 'desc_') : null,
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
        const { error: rpcErr } = await supabase.rpc('admin_update_row', { p_table: 'events', p_id: eventId, p_data: data });
        if (rpcErr) throw rpcErr;
        router.push(`/${currentLocale}/admin/events/${eventId}`);
      } else {
        const { data: id, error: rpcErr } = await supabase.rpc('admin_create_event', { p_data: data });
        if (rpcErr) throw rpcErr;
        router.push(`/${currentLocale}/admin/events/${id}`);
      }
    } catch (err: any) {
      setError(err.message || (isEdit ? 'Failed to save event.' : 'Failed to create event.'));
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
          <Link href={isEdit ? `/${currentLocale}/admin/events/${eventId}` : `/${currentLocale}/admin/events`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors">
            <ArrowLeft className="size-5 text-white" />
          </Link>
          <div>
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{isEdit ? 'Edit Event' : 'Add Event'}</h2>
            {isEdit && <p className="mt-1 text-sm text-white/60">{form.title}</p>}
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
            {isEdit ? 'Save Changes' : 'Create Event'}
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
            <TextField label="Title" required value={form.title} onChange={(v) => set('title', v)} />
            <TextArea label="About" value={form.about} onChange={(v) => set('about', v)} rows={6} />
            <Toggle label="Show about" hint="Show the About text on the event page" value={form.show_about} onChange={(v) => set('show_about', v)} />
            <TextField label="Cover photo URL" value={form.cover_photo} onChange={(v) => set('cover_photo', v)} placeholder="https://..." />
            {form.cover_photo && <img src={form.cover_photo} alt="" className="max-h-48 rounded-lg object-cover" />}
          </Section>

          <Section title="Time">
            <Field label="Starts at" required>
              <DateTimePicker value={form.starts_at} onChange={(v) => set('starts_at', v)} defaultTime="22:00" placeholder="Pick start date & time" />
            </Field>
            <Field label="Ends at" hint="Optional. If empty, the app treats the event as 4 hours long.">
              <DateTimePicker
                value={form.ends_at}
                onChange={(v) => set('ends_at', v)}
                defaultTime="04:00"
                minDate={form.starts_at}
                placeholder="Pick end date & time"
                shortcuts={form.starts_at ? [
                  { label: '+4 hours', value: addHours(form.starts_at, 4) },
                  { label: '+6 hours', value: addHours(form.starts_at, 6) },
                  { label: '+8 hours', value: addHours(form.starts_at, 8) },
                  { label: 'Next morning 06:00', value: nextMorning(form.starts_at, '06:00') },
                ] : []}
              />
            </Field>
            {form.starts_at && (
              <p className="text-xs text-white/40">
                Shown in the app until{' '}
                <span className="text-white/70">
                  {new Date(addHours(form.ends_at || addHours(form.starts_at, 4), 24)).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>{' '}
                (set automatically: end time + 24 hours).
              </p>
            )}
          </Section>

          <Section title="Location">
            <Field label="Venue" hint="Picking a venue fills address and coordinates">
              <select value={form.venue_id} onChange={(e) => pickVenue(e.target.value)} className={selectCls}>
                <option value="">— No venue —</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </Field>
            <TextField label="Address" value={form.address} onChange={(v) => set('address', v)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Latitude" type="number" step="any" value={form.latitude} onChange={(v) => set('latitude', v)} />
              <TextField label="Longitude" type="number" step="any" value={form.longitude} onChange={(v) => set('longitude', v)} />
            </div>
          </Section>

          <Section title="Organizer & artists">
            <Field label="Organization" hint="Fills promoter name, slug and logo">
              <select value={form.organization_id} onChange={(e) => pickOrg(e.target.value)} className={selectCls}>
                <option value="">— No organization —</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Promoter name" value={form.promoter_name} onChange={(v) => set('promoter_name', v)} />
              <TextField label="Promoter slug" value={form.promoter_slug} onChange={(v) => set('promoter_slug', v)} />
            </div>
            <TextField label="Promoter logo URL" value={form.promoter_logo} onChange={(v) => set('promoter_logo', v)} />
            <TextField label="Company ID" value={form.company_id} onChange={(v) => set('company_id', v)} placeholder="uuid (optional)" />
            <Field label="Artists" hint="SoundCloud link is optional">
              <div className="space-y-2">
                {artists.map((a, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                    <Input value={a.name} placeholder="Artist name" className={inputCls}
                      onChange={(e) => setArtists((p) => p.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                    <Input value={a.soundcloud} placeholder="https://soundcloud.com/..." className={inputCls}
                      onChange={(e) => setArtists((p) => p.map((x, j) => (j === i ? { ...x, soundcloud: e.target.value } : x)))} />
                    <Button type="button" variant="ghost" size="icon" className="text-white/50 hover:text-white"
                      onClick={() => setArtists((p) => (p.length > 1 ? p.filter((_, j) => j !== i) : [{ name: '', soundcloud: '' }]))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
                <button type="button" onClick={() => setArtists((p) => [...p, { name: '', soundcloud: '' }])} className="text-xs text-live-red hover:underline">+ Add artist</button>
              </div>
            </Field>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Tickets & promo">
            <TextField label="Ticket URL" value={form.ticket_url} onChange={(v) => set('ticket_url', v)} placeholder="https://..." />
            <TextField label="Capacity" type="number" value={form.capacity} onChange={(v) => set('capacity', v)} />
            <Field label="Promo code" hint="Pick an existing code from the Promo Codes tab, or type a one-off code below">
              <select value={form.promo_id} onChange={(e) => set('promo_id', e.target.value)} className={selectCls}>
                <option value="">— None / custom code —</option>
                {promos.map((p) => (
                  <option key={p.id} value={p.id}>{p.code}{p.discount ? ` · ${p.discount}%` : ''}</option>
                ))}
              </select>
            </Field>
            {!form.promo_id && (
              <>
                <TextField label="Custom promo code" value={form.promo_code} onChange={(v) => set('promo_code', v)} />
                {form.promo_code.trim() && (
                  <LangTextField label="Promo code description" value={promoDesc} onChange={setPromoDesc} />
                )}
              </>
            )}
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
          </Section>

          <Section title="Source">
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Source" value={form.source} onChange={(v) => set('source', v)} hint="Default: admin" />
              <TextField label="Source slug" value={form.source_slug} onChange={(v) => set('source_slug', v)} />
            </div>
          </Section>
        </div>
      </div>
      <ConfirmDeleteDialog
        open={showDelete}
        title="Delete event"
        name={form.title || 'This event'}
        consequences={['Also deletes its guest list requests, check-ins, favorites, views, ticket clicks, playlists, tags and promotions.', 'It is removed from its promo code.']}
        onCancel={() => setShowDelete(false)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  );
}
