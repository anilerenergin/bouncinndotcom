'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Loader2, AlertTriangle, Search, ArrowUpDown, Building2, Pencil, Check, X, EyeOff, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface OrganizationData {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  source: string;
  status: 'active' | 'hidden' | 'deleted';
  created_at: string;
  updated_at: string;
  events: { count: number }[];
}

type SortCol = 'events' | 'name' | 'created_at';

export default function OrganizationsView() {
  const [orgs, setOrgs] = useState<OrganizationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortCol>('events');
  const [sortDesc, setSortDesc] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editLogo, setEditLogo] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchOrgs = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase
        .from('organizations')
        .select('id, name, slug, logo_url, source, status, created_at, updated_at, events(count)');
      if (err) throw err;
      setOrgs((data as OrganizationData[]) || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load organizations.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrgs(); }, [fetchOrgs]);

  const eventCount = (o: OrganizationData) => o.events?.[0]?.count ?? 0;

  const visible = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = orgs.filter((o) =>
      (statusFilter === 'all' ? o.status !== 'deleted' : o.status === statusFilter) &&
      (sourceFilter === 'all' || (o.source || '') === sourceFilter) &&
      (!q || o.name?.toLowerCase().includes(q) || o.slug?.toLowerCase().includes(q))
    );
    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'events') cmp = eventCount(a) - eventCount(b);
      else if (sortBy === 'name') cmp = (a.name || '').localeCompare(b.name || '');
      else cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortDesc ? -cmp : cmp;
    });
    return list;
  }, [orgs, searchTerm, statusFilter, sourceFilter, sortBy, sortDesc]);

  const sources = useMemo(
    () => Array.from(new Set(orgs.map((o) => o.source || ''))).sort(),
    [orgs]
  );

  const handleSort = (col: SortCol) => {
    if (sortBy === col) setSortDesc(!sortDesc);
    else { setSortBy(col); setSortDesc(col !== 'name'); }
  };

  const updateOrg = async (id: string, patch: Partial<OrganizationData>) => {
    setSavingId(id);
    setError('');
    try {
      const { error: err } = await supabase
        .from('organizations')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (err) throw err;
      setOrgs((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to update organization.');
      return false;
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = (o: OrganizationData) => {
    setEditingId(o.id);
    setEditName(o.name || '');
    setEditLogo(o.logo_url || '');
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;
    const ok = await updateOrg(id, { name: editName.trim(), logo_url: editLogo.trim() || null });
    if (ok) setEditingId(null);
  };

  const totalEvents = orgs.reduce((sum, o) => sum + eventCount(o), 0);

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Organizations</h2>
          <p className="mt-1 text-sm text-white/60">
            Showing {visible.length} of {orgs.length} organizations · {totalEvents} linked events.
          </p>
        </div>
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
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or slug..."
                className="h-10 w-full pl-9 bg-black/40 border-white/10 text-sm focus-visible:ring-live-red/40 focus-visible:border-live-red/60"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white focus:border-live-red/60 focus:outline-none focus:ring-1 focus:ring-live-red/40"
            >
              <option value="all">All (not deleted)</option>
              <option value="active">Active</option>
              <option value="hidden">Hidden</option>
              <option value="deleted">Deleted</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Source</label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white capitalize focus:border-live-red/60 focus:outline-none focus:ring-1 focus:ring-live-red/40"
            >
              <option value="all">All Sources</option>
              {sources.map((s) => (
                <option key={s} value={s}>{s || '(none)'}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111114] overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm text-white/80">
            <thead className="bg-white/5 text-xs uppercase text-white/60 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap cursor-pointer hover:text-white" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-2">Organization {sortBy === 'name' && <ArrowUpDown className="size-3" />}</div>
                </th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap">Source</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap text-right cursor-pointer hover:text-white" onClick={() => handleSort('events')}>
                  <div className="flex items-center justify-end gap-2">Events {sortBy === 'events' && <ArrowUpDown className="size-3" />}</div>
                </th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap text-right cursor-pointer hover:text-white" onClick={() => handleSort('created_at')}>
                  <div className="flex items-center justify-end gap-2">Added {sortBy === 'created_at' && <ArrowUpDown className="size-3" />}</div>
                </th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 relative">
              {isLoading && (
                <tr><td colSpan={6} className="h-64 relative">
                  <div className="absolute inset-0 flex items-center justify-center bg-[#111114]/50 backdrop-blur-sm z-10">
                    <Loader2 className="size-8 animate-spin text-live-red" />
                  </div>
                </td></tr>
              )}
              {!isLoading && visible.length === 0 ? (
                <tr><td colSpan={6} className="h-64 text-center text-white/40">
                  <Building2 className="mx-auto mb-3 size-8 opacity-20" />
                  <p>No organizations found.</p>
                </td></tr>
              ) : (
                !isLoading && visible.map((org) => {
                  const isEditing = editingId === org.id;
                  const isSaving = savingId === org.id;
                  return (
                    <tr key={org.id} className="hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                            {(isEditing ? editLogo : org.logo_url) ? (
                              <img src={(isEditing ? editLogo : org.logo_url) as string} alt={org.name} className="h-full w-full object-cover" />
                            ) : (
                              <Building2 className="size-5 text-white/50" />
                            )}
                          </div>
                          {isEditing ? (
                            <div className="space-y-1.5 min-w-[240px]">
                              <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Name" className="h-8 bg-black/40 border-white/10 text-sm" />
                              <Input value={editLogo} onChange={(e) => setEditLogo(e.target.value)} placeholder="Logo URL" className="h-8 bg-black/40 border-white/10 text-xs font-mono" />
                            </div>
                          ) : (
                            <div>
                              <div className="font-bold text-white max-w-[240px] truncate">{org.name}</div>
                              <div className="text-xs text-white/50 font-mono truncate max-w-[240px]">{org.slug}</div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          org.status === 'active' ? 'bg-green-500/20 text-green-400'
                            : org.status === 'hidden' ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>{org.status}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap capitalize text-white/60">{org.source || '—'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-white">{eventCount(org)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-white/60">
                        {org.created_at ? new Date(org.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {isSaving ? (
                          <Loader2 className="ml-auto size-4 animate-spin text-live-red" />
                        ) : isEditing ? (
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => saveEdit(org.id)} className="size-8 text-green-400 hover:text-green-300" title="Save">
                              <Check className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} className="size-8 text-white/50 hover:text-white" title="Cancel">
                              <X className="size-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" onClick={() => startEdit(org)} className="size-8" title="Edit name / logo">
                              <Pencil className="size-4" />
                            </Button>
                            {org.status === 'active' ? (
                              <Button variant="ghost" size="icon" onClick={() => updateOrg(org.id, { status: 'hidden' })} className="size-8" title="Hide">
                                <EyeOff className="size-4" />
                              </Button>
                            ) : (
                              <Button variant="ghost" size="icon" onClick={() => updateOrg(org.id, { status: 'active' })} className="size-8" title="Make active">
                                <Eye className="size-4" />
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
