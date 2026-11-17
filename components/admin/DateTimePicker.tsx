'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Calendar + time picker. Value is a local "YYYY-MM-DDTHH:mm" string
 * (same as <input type="datetime-local">), or '' when empty.
 */

const pad = (n: number) => String(n).padStart(2, '0');
const toValue = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parse = (v: string): Date | null => {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const QUICK_TIMES = ['18:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '04:00', '06:00'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export interface DateTimeShortcut { label: string; value: string }

export default function DateTimePicker(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Default time used when a day is picked before any time (e.g. "22:00"). */
  defaultTime?: string;
  /** Extra one-click options, e.g. "+6 hours" for an end time. */
  shortcuts?: DateTimeShortcut[];
  /** Days before this are dimmed (not blocked). */
  minDate?: string;
}) {
  const { value, onChange, placeholder = 'Pick date & time', defaultTime = '22:00', shortcuts = [] } = props;
  const selected = parse(value);
  const minDate = parse(props.minDate || '');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const base = selected || minDate || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const base = parse(value) || parse(props.minDate || '') || new Date();
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    return Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), 1 - offset + i));
  }, [view]);

  const today = new Date();
  const hh = selected ? selected.getHours() : Number(defaultTime.split(':')[0]);
  const mm = selected ? selected.getMinutes() : Number(defaultTime.split(':')[1]);

  const pickDay = (d: Date) => {
    const n = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm);
    onChange(toValue(n));
  };
  const setTime = (h: number, m: number) => {
    const base = selected || minDate || today;
    onChange(toValue(new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m)));
  };

  const label = selected
    ? selected.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
      ' · ' + `${pad(selected.getHours())}:${pad(selected.getMinutes())}`
    : '';

  const selectCls = 'h-9 rounded-md border border-white/10 bg-black/40 px-2 text-sm text-white focus:border-live-red/60 focus:outline-none';

  return (
    <div className="relative" ref={ref}>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`flex h-10 flex-1 items-center gap-2 rounded-md border px-3 text-left text-sm transition-colors ${
            open ? 'border-live-red/60 ring-1 ring-live-red/40' : 'border-white/10 hover:border-white/30'
          } bg-black/40`}
        >
          <CalendarDays className="size-4 shrink-0 text-white/40" />
          <span className={selected ? 'text-white' : 'text-white/40'}>{label || placeholder}</span>
        </button>
        {selected && (
          <button type="button" onClick={() => onChange('')} title="Clear"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-black/40 text-white/40 hover:text-white">
            <X className="size-4" />
          </button>
        )}
      </div>

      {shortcuts.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shortcuts.map((s) => (
            <button key={s.label} type="button" onClick={() => onChange(s.value)}
              className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white">
              {s.label}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#16161a] p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
              className="flex size-8 items-center justify-center rounded-md hover:bg-white/10"><ChevronLeft className="size-4" /></button>
            <span className="text-sm font-bold">
              {view.toLocaleString(undefined, { month: 'long', year: 'numeric' })}
            </span>
            <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
              className="flex size-8 items-center justify-center rounded-md hover:bg-white/10"><ChevronRight className="size-4" /></button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => <span key={w} className="pb-1 text-[10px] font-bold uppercase text-white/40">{w}</span>)}
            {days.map((d) => {
              const inMonth = d.getMonth() === view.getMonth();
              const isSel = selected && sameDay(d, selected);
              const isToday = sameDay(d, today);
              const beforeMin = minDate && d < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
              return (
                <button key={d.toISOString()} type="button" onClick={() => pickDay(d)}
                  className={`h-9 rounded-md text-sm transition-colors ${
                    isSel ? 'bg-live-red font-bold text-white'
                      : isToday ? 'border border-live-red/50 text-white hover:bg-white/10'
                      : inMonth && !beforeMin ? 'text-white/80 hover:bg-white/10'
                      : 'text-white/25 hover:bg-white/5'
                  }`}>
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-white/10 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Time</span>
              <div className="flex items-center gap-1">
                <select value={hh} onChange={(e) => setTime(Number(e.target.value), mm)} className={selectCls}>
                  {HOURS.map((h) => <option key={h} value={h}>{pad(h)}</option>)}
                </select>
                <span className="text-white/40">:</span>
                <select value={MINUTES.includes(mm) ? mm : mm} onChange={(e) => setTime(hh, Number(e.target.value))} className={selectCls}>
                  {(MINUTES.includes(mm) ? MINUTES : [...MINUTES, mm].sort((a, b) => a - b)).map((m) => (
                    <option key={m} value={m}>{pad(m)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {QUICK_TIMES.map((t) => {
                const [h, m] = t.split(':').map(Number);
                const active = selected && hh === h && mm === m;
                return (
                  <button key={t} type="button" onClick={() => setTime(h, m)}
                    className={`rounded-md py-1.5 text-xs ${active ? 'bg-live-red text-white' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex justify-between">
            <button type="button" onClick={() => { pickDay(today); setView(new Date(today.getFullYear(), today.getMonth(), 1)); }}
              className="text-xs text-white/50 hover:text-white">Today</button>
            <button type="button" onClick={() => setOpen(false)}
              className="rounded-md bg-live-red px-3 py-1 text-xs font-bold text-white hover:bg-live-red/90">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Adds hours to a "YYYY-MM-DDTHH:mm" value. */
export function addHours(v: string, h: number): string {
  const d = parse(v);
  if (!d) return '';
  return toValue(new Date(d.getTime() + h * 3600_000));
}

/** Next morning at HH:mm after the given value. */
export function nextMorning(v: string, time = '06:00'): string {
  const d = parse(v);
  if (!d) return '';
  const [h, m] = time.split(':').map(Number);
  const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() >= h ? 1 : 0), h, m);
  return toValue(n);
}

/** ISO / Date → local "YYYY-MM-DDTHH:mm" (NOT toISOString, which is UTC). */
export function toLocalValue(v: string | Date | null | undefined): string {
  if (!v) return '';
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? '' : toValue(d);
}
