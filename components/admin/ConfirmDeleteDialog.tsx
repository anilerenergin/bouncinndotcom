'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * Delete confirmation with a typed check. Errors are shown inside the dialog,
 * so a failed delete is never silent.
 */
export default function ConfirmDeleteDialog(props: {
  open: boolean;
  title: string;
  name: string;
  consequences: string[];
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { open, title, name, consequences, onCancel, onConfirm } = props;
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setTyped(''); setError(''); setBusy(false); } }, [open]);

  if (!open) return null;
  const ok = typed.trim().toUpperCase() === 'DELETE';

  const confirm = async () => {
    if (!ok || busy) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err: any) {
      const msg: string = err?.message || 'Delete failed.';
      setError(
        /admin_delete_row|could not find the function|schema cache/i.test(msg)
          ? `${msg} — the delete function isn't in the database yet. Apply migration 20261117000028_admin_get_update_delete_row.sql (after 023).`
          : msg,
      );
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => !busy && onCancel()}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-md rounded-2xl border border-red-500/30 bg-[#111114] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500/15">
            <Trash2 className="size-5 text-red-400" />
          </div>
          <div>
            <h3 className="font-bold text-white">{title}</h3>
            <p className="mt-1 text-sm text-white/60">
              <span className="font-semibold text-white">{name}</span> will be permanently deleted. This cannot be undone.
            </p>
          </div>
        </div>

        <ul className="mb-4 list-disc space-y-1 pl-5 text-xs text-white/50">
          {consequences.map((c) => <li key={c}>{c}</li>)}
          <li>To just hide it instead, cancel and set Status to Inactive.</li>
        </ul>

        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Type DELETE to confirm</label>
        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') confirm(); if (e.key === 'Escape' && !busy) onCancel(); }}
          placeholder="DELETE"
          className="bg-black/40 border-white/10"
        />

        {error && (
          <div className="mt-3 flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button onClick={confirm} disabled={!ok || busy} className="bg-red-600 hover:bg-red-500 text-white gap-2">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Delete permanently
          </Button>
        </div>
      </div>
    </div>
  );
}
