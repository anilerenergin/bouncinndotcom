'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Loader2, AlertTriangle, Search, RefreshCw, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface CronJob {
  jobid: number;
  jobname: string | null;
  schedule: string;
  command: string;
  active: boolean;
  database: string;
  username: string;
  last_run_start: string | null;
  last_run_end: string | null;
  last_status: string | null;
  last_message: string | null;
  runs_24h: number;
  failures_24h: number;
}

function timeAgo(iso: string | null) {
  if (!iso) return '—';
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

function duration(start: string | null, end: string | null) {
  if (!start || !end) return '';
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export default function CronJobsView() {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'disabled' | 'failing'>('all');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data, error: err } = await supabase.rpc('admin_list_cron_jobs');
      if (err) throw err;
      setJobs((data as CronJob[]) || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load cron jobs.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const toggle = async (job: CronJob) => {
    const next = !job.active;
    if (!next && !confirm(`Disable "${job.jobname || job.jobid}"? It will stop running until re-enabled.`)) return;
    setTogglingId(job.jobid);
    setError('');
    try {
      const { error: err } = await supabase.rpc('admin_set_cron_job_active', { p_jobid: job.jobid, p_active: next });
      if (err) throw err;
      setJobs((prev) => prev.map((j) => (j.jobid === job.jobid ? { ...j, active: next } : j)));
    } catch (err: any) {
      setError(err.message || 'Failed to update job.');
    } finally {
      setTogglingId(null);
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) =>
      (filter === 'all' ||
        (filter === 'active' && j.active) ||
        (filter === 'disabled' && !j.active) ||
        (filter === 'failing' && j.last_status === 'failed')) &&
      (!q || (j.jobname || '').toLowerCase().includes(q) || j.command.toLowerCase().includes(q))
    );
  }, [jobs, search, filter]);

  const activeCount = jobs.filter((j) => j.active).length;
  const failingCount = jobs.filter((j) => j.last_status === 'failed').length;

  const toggleExpand = (id: number) =>
    setExpanded((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Cron Jobs</h2>
          <p className="mt-1 text-sm text-white/60">
            {jobs.length} jobs · {activeCount} active · {jobs.length - activeCount} disabled
            {failingCount > 0 && <span className="text-red-400"> · {failingCount} last run failed</span>}
          </p>
        </div>
        <Button onClick={fetchJobs} disabled={isLoading} variant="outline" className="border-white/20 hover:bg-white/10 gap-2">
          <RefreshCw className={`size-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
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
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or command..."
                className="h-10 w-full pl-9 bg-black/40 border-white/10 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Show</label>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white">
              <option value="all">All jobs</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
              <option value="failing">Last run failed</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111114] overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white/80">
            <thead className="bg-white/5 text-xs uppercase text-white/60 border-b border-white/10">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider">Job</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap">Schedule</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap">Last run</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap text-right">Runs / fails (24h)</th>
                <th className="px-6 py-4 font-bold tracking-wider whitespace-nowrap text-right">Enabled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={5} className="h-64 text-center"><Loader2 className="mx-auto size-8 animate-spin text-live-red" /></td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={5} className="h-64 text-center text-white/40">
                  <Clock className="mx-auto mb-3 size-8 opacity-20" /><p>No cron jobs found.</p>
                </td></tr>
              ) : visible.map((j) => {
                const open = expanded.has(j.jobid);
                return (
                  <tr key={j.jobid} className={`align-top hover:bg-white/5 ${j.active ? '' : 'opacity-60'}`}>
                    <td className="px-6 py-4">
                      <button onClick={() => toggleExpand(j.jobid)} className="flex items-start gap-2 text-left">
                        {open ? <ChevronDown className="mt-0.5 size-4 shrink-0 text-white/40" /> : <ChevronRight className="mt-0.5 size-4 shrink-0 text-white/40" />}
                        <span>
                          <span className="block font-bold text-white">{j.jobname || `job #${j.jobid}`}</span>
                          <span className={`block font-mono text-xs text-white/50 ${open ? 'whitespace-pre-wrap break-all' : 'truncate max-w-[360px]'}`}>{j.command}</span>
                          {open && (
                            <span className="mt-2 block text-xs text-white/40">
                              id {j.jobid} · db {j.database} · user {j.username}
                              {j.last_message && <span className="mt-1 block font-mono whitespace-pre-wrap break-all text-white/60">{j.last_message}</span>}
                            </span>
                          )}
                        </span>
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-white/70">{j.schedule}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {j.last_status ? (
                        <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          j.last_status === 'succeeded' ? 'bg-green-500/20 text-green-400'
                            : j.last_status === 'failed' ? 'bg-red-500/20 text-red-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>{j.last_status}</span>
                      ) : <span className="text-white/30">never</span>}
                      <span className="ml-2 text-xs text-white/50" title={j.last_run_start || ''}>
                        {timeAgo(j.last_run_start)} {duration(j.last_run_start, j.last_run_end) && `· ${duration(j.last_run_start, j.last_run_end)}`}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="font-bold text-white">{j.runs_24h}</span>
                      <span className="text-white/30"> / </span>
                      <span className={j.failures_24h > 0 ? 'font-bold text-red-400' : 'text-white/50'}>{j.failures_24h}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      {togglingId === j.jobid ? (
                        <Loader2 className="ml-auto size-5 animate-spin text-live-red" />
                      ) : (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={j.active}
                          onClick={() => toggle(j)}
                          style={{ padding: '2px' }}
                          className={`inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${j.active ? 'bg-live-red' : 'bg-white/20'}`}
                        >
                          <span className="h-5 w-5 rounded-full bg-white shadow transition-transform" style={{ transform: j.active ? 'translateX(20px)' : 'translateX(0)' }} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
