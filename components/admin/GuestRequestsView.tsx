'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import {
  Loader2, AlertTriangle, Search, ChevronLeft, ChevronRight, Check, X, RefreshCw, UserCheck, Calendar, MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { selectCls } from '@/components/admin/AdminFormFields';

interface MiniUser { id: string; username: string | null; first_name: string | null; last_name: string | null; photo_url: string | null }

interface GuestRequest {
  id: string;
  status: string;
  guest_type: string;
  created_at: string;
  approved_at: string | null;
  approved_by_username: string | null;
  requested_for: string | null;
  agreed_policy: boolean | null;
  event_id: string | null;
  event_title: string | null;
  event_starts_at: string | null;
  event_cover: string | null;
  venue_id: string | null;
  venue_name: string | null;
  venue_cover: string | null;
  requester: MiniUser;
  guests: MiniUser[];
}

const STATUSES = ['pending', 'approved', 'used', 'cancelled_by_venue', 'cancelled_by_user', 'cancelled'] as const;
const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending', approved: 'Approved', used: 'Used (checked in)',
  cancelled_by_venue: 'Rejected', cancelled_by_user: 'Cancelled by user', cancelled: 'Cancelled',
};
const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  approved: 'bg-green-500/20 text-green-400',
  used: 'bg-blue-500/20 text-blue-300',
  cancelled_by_venue: 'bg-red-500/20 text-red-400',
  cancelled_by_user: 'bg-white/10 text-white/50',
  cancelled: 'bg-white/10 text-white/50',
};

const fullName = (u: MiniUser) => [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || 'Unknown';
const fmt = (iso: string | null, withTime = true) =>
  iso ? new Date(iso).toLocaleString(undefined, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—';

function Avatar({ u }: { u: MiniUser }) {
  return (
    <div className="size-9 shrink-0 overflow-hidden rounded-full bg-white/10">
      {u.photo_url ? <img src={u.photo_url} alt="" className="h-full w-full object-cover" />
        : <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white/40">{fullName(u).slice(0, 1)}</div>}
    </div>
  );
}

export default function GuestRequestsView() {
  const params = useParams();
  const currentLocale = (params.locale as string) || 'en';

  const [requests, setRequests] = useState<GuestRequest[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [status, setStatus] = useState<string>('pending');
  const [target, setTarget] = useState<'all' | 'event' | 'venue'>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const limit = 50;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('admin_list_guest_requests', {
        p_status: status, p_target: target, p_search: debouncedSearch || null,
        p_limit: limit, p_offset: (page - 1) * limit,
      });
      if (err) throw err;
      const d = data as { totalCount: number; counts: Record<string, number>; requests: GuestRequest[] };
      setRequests(d.requests || []);
      setCounts(d.counts || {});
      setTotalCount(d.totalCount || 0);
      setSelected(new Set());
    } catch (err: any) {
      setError(err.message || 'Failed to load guest requests.');
    } finally {
      setIsLoading(false);
    }
  }, [status, target, debouncedSearch, page]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);
  useEffect(() => { setPage(1); }, [status, target, debouncedSearch]);

  const setRequestStatus = async (ids: string[], next: string) => {
    if (!ids.length) return;
    if (next === 'cancelled_by_venue' && !confirm(`Reject ${ids.length} request(s)?`)) return;
    setBusy((p) => new Set([...p, ...ids]));
    setError('');
    try {
      const { error: err } = await supabase.rpc('admin_set_guest_request_status', { p_ids: ids, p_status: next });
      if (err) throw err;
      await fetchRequests();
    } catch (err: any) {
      setError(err.message || 'Failed to update request.');
    } finally {
      setBusy((p) => { const n = new Set(p); ids.forEach((i) => n.delete(i)); return n; });
    }
  };

  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
  const totalPages = Math.ceil(totalCount / limit) || 1;
  const pendingOnPage = requests.filter((r) => r.status === 'pending').map((r) => r.id);
  const selectedIds = [...selected];
  const toggleSel = (id: string) => setSelected((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Guest Requests</h2>
          <p className="mt-1 text-sm text-white/60">
            {allCount} requests · <span className="text-yellow-400">{counts.pending || 0} pending</span> · {counts.approved || 0} approved
          </p>
        </div>
        <Button onClick={fetchRequests} disabled={isLoading} variant="outline" className="border-white/20 hover:bg-white/10 gap-2">
          <RefreshCw className={`size-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {error && (
        <div className="mb-6 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {(['all', ...STATUSES] as string[]).map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${status === s ? 'bg-live-red text-white' : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'}`}>
            {s === 'all' ? 'All' : STATUS_LABEL[s]} <span className="opacity-60">{s === 'all' ? allCount : counts[s] || 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-6 rounded-xl border border-white/10 bg-[#111114] p-4 lg:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-white/40" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="User, event or venue..."
                className="h-10 w-full pl-9 bg-black/40 border-white/10 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">For</label>
            <select value={target} onChange={(e) => setTarget(e.target.value as typeof target)} className={selectCls}>
              <option value="all">Events & venues</option>
              <option value="event">Events only</option>
              <option value="venue">Venues only</option>
            </select>
          </div>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-live-red/30 bg-live-red/10 p-3 text-sm">
          <span>{selectedIds.length} selected</span>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setRequestStatus(selectedIds, 'approved')} className="bg-green-600 hover:bg-green-500 text-white gap-1"><Check className="size-4" /> Approve</Button>
            <Button size="sm" variant="outline" onClick={() => setRequestStatus(selectedIds, 'cancelled_by_venue')} className="border-red-500/30 text-red-300 hover:bg-red-500/10 gap-1"><X className="size-4" /> Reject</Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-[#111114] overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm text-white/80">
            <thead className="bg-white/5 text-xs uppercase text-white/60 border-b border-white/10">
              <tr>
                <th className="px-4 py-4 w-8">
                  <input type="checkbox" className="accent-[#ff2d55]" disabled={!pendingOnPage.length}
                    checked={pendingOnPage.length > 0 && pendingOnPage.every((id) => selected.has(id))}
                    onChange={(e) => setSelected(e.target.checked ? new Set(pendingOnPage) : new Set())}
                    title="Select all pending on this page" />
                </th>
                <th className="px-4 py-4 font-bold tracking-wider">Requested by</th>
                <th className="px-4 py-4 font-bold tracking-wider">Event / Venue</th>
                <th className="px-4 py-4 font-bold tracking-wider whitespace-nowrap">For night</th>
                <th className="px-4 py-4 font-bold tracking-wider whitespace-nowrap">Requested at</th>
                <th className="px-4 py-4 font-bold tracking-wider">Status</th>
                <th className="px-4 py-4 font-bold tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={7} className="h-64 text-center"><Loader2 className="mx-auto size-8 animate-spin text-live-red" /></td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={7} className="h-64 text-center text-white/40">
                  <UserCheck className="mx-auto mb-3 size-8 opacity-20" /><p>No guest requests found.</p>
                </td></tr>
              ) : requests.map((r) => {
                const isBusy = busy.has(r.id);
                const isEvent = !!r.event_id;
                const cover = isEvent ? r.event_cover : r.venue_cover;
                return (
                  <tr key={r.id} className="align-top hover:bg-white/5">
                    <td className="px-4 py-4">
                      <input type="checkbox" className="accent-[#ff2d55]" disabled={r.status !== 'pending'}
                        checked={selected.has(r.id)} onChange={() => toggleSel(r.id)} />
                    </td>
                    <td className="px-4 py-4">
                      <Link href={`/${currentLocale}/admin/users/${r.requester.id}`} className="flex items-center gap-3 hover:underline">
                        <Avatar u={r.requester} />
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white max-w-[180px]">{fullName(r.requester)}</div>
                          {r.requester.username && <div className="truncate text-xs text-white/50">@{r.requester.username}</div>}
                        </div>
                      </Link>
                      {r.guests.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-white/50">
                          <span>+{r.guests.length} guest{r.guests.length > 1 ? 's' : ''}:</span>
                          {r.guests.map((g) => (
                            <Link key={g.id} href={`/${currentLocale}/admin/users/${g.id}`} className="rounded-full bg-white/5 px-2 py-0.5 hover:text-white">
                              {fullName(g)}
                            </Link>
                          ))}
                        </div>
                      )}
                      {r.guest_type !== 'request' && <div className="mt-1 text-[10px] font-bold uppercase text-white/40">{r.guest_type}</div>}
                    </td>
                    <td className="px-4 py-4">
                      <Link href={isEvent ? `/${currentLocale}/admin/events/${r.event_id}` : `/${currentLocale}/admin/venues/${r.venue_id}`}
                        className="flex items-center gap-3 hover:underline">
                        <div className="size-10 shrink-0 overflow-hidden rounded bg-white/10">
                          {cover ? <img src={cover} alt="" className="h-full w-full object-cover" />
                            : isEvent ? <Calendar className="m-2.5 size-5 text-white/30" /> : <MapPin className="m-2.5 size-5 text-white/30" />}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white max-w-[220px]">{isEvent ? r.event_title : r.venue_name}</div>
                          <div className="truncate text-xs text-white/50 max-w-[220px]">
                            {isEvent ? <>Event{r.venue_name ? ` · ${r.venue_name}` : ''}</> : 'Venue'}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-white/70">
                      {r.requested_for ? fmt(r.requested_for + 'T12:00:00', false) : isEvent ? fmt(r.event_starts_at, false) : '—'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-white/70">{fmt(r.created_at)}</td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLE[r.status] || 'bg-white/10 text-white/50'}`}>
                        {STATUS_LABEL[r.status] || r.status}
                      </span>
                      {r.approved_at && (
                        <div className="mt-1 text-xs text-white/40">
                          {fmt(r.approved_at)}{r.approved_by_username ? ` · @${r.approved_by_username}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right">
                      {isBusy ? (
                        <Loader2 className="ml-auto size-5 animate-spin text-live-red" />
                      ) : r.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" onClick={() => setRequestStatus([r.id], 'approved')} className="bg-green-600 hover:bg-green-500 text-white gap-1">
                            <Check className="size-4" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setRequestStatus([r.id], 'cancelled_by_venue')} className="border-red-500/30 text-red-300 hover:bg-red-500/10">
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : r.status === 'approved' ? (
                        <Button size="sm" variant="ghost" onClick={() => setRequestStatus([r.id], 'cancelled_by_venue')} className="text-white/50 hover:text-red-300">
                          Revoke
                        </Button>
                      ) : r.status === 'cancelled_by_venue' ? (
                        <Button size="sm" variant="ghost" onClick={() => setRequestStatus([r.id], 'approved')} className="text-white/50 hover:text-green-300">
                          Approve anyway
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/10 px-6 py-4 flex items-center justify-between bg-black/20 mt-auto">
          <p className="text-sm text-white/50">{totalCount} results</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1 || isLoading} className="size-8 border-white/10 bg-transparent">
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm font-medium px-2">Page {page} of {totalPages}</span>
            <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages || isLoading} className="size-8 border-white/10 bg-transparent">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
