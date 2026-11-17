'use client';

import { ReactNode } from 'react';
import { Input } from '@/components/ui/input';

export const inputCls = 'bg-black/40 border-white/10 text-sm';
export const selectCls =
  'h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white focus:border-live-red/60 focus:outline-none focus:ring-1 focus:ring-live-red/40';
export const textareaCls =
  'w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white resize-y';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
      <h3 className="text-sm font-bold uppercase tracking-wider text-white/60">{title}</h3>
      {children}
    </div>
  );
}

export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">
        {label}{required && <span className="text-live-red"> *</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-white/40">{hint}</p>}
    </div>
  );
}

export function TextField(props: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; hint?: string; required?: boolean; step?: string;
}) {
  return (
    <Field label={props.label} hint={props.hint} required={props.required}>
      <Input
        type={props.type || 'text'}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        className={inputCls}
      />
    </Field>
  );
}

export function TextArea(props: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; hint?: string; mono?: boolean }) {
  return (
    <Field label={props.label} hint={props.hint}>
      <textarea
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        rows={props.rows || 4}
        placeholder={props.placeholder}
        className={`${textareaCls} ${props.mono ? 'font-mono text-xs' : ''}`}
      />
    </Field>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-white/10 bg-black/20 p-3">
      <span>
        <span className="block text-sm font-medium text-white">{label}</span>
        {hint && <span className="block text-xs text-white/40">{hint}</span>}
      </span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4 accent-[#ff2d55]" />
    </label>
  );
}

/** Parses a JSON textarea value. Empty → null. Throws with the field name on bad JSON. */
export function parseJsonField(label: string, value: string): unknown {
  if (!value.trim()) return null;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${label}: invalid JSON`);
  }
}

export function numOrNull(v: string): number | null {
  if (v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ---------- Multi-language text (no JSON for the admin) ----------

export const LANGS = ['en', 'tr', 'de', 'nl'] as const;
export type Lang = typeof LANGS[number];
export type LangText = Record<Lang, string>;
export const emptyLangText = (): LangText => ({ en: '', tr: '', de: '', nl: '' });
const LANG_NAMES: Record<Lang, string> = { en: 'English', tr: 'Turkish', de: 'German', nl: 'Dutch' };

/** Builds {prefix+lang: text} from the filled-in languages only. Empty → null. */
export function langTextToJson(t: LangText, prefix = ''): Record<string, string> | null {
  const out: Record<string, string> = {};
  LANGS.forEach((l) => { if (t[l].trim()) out[prefix + l] = t[l].trim(); });
  return Object.keys(out).length ? out : null;
}

/** Reads {en: ..} or {desc_en: ..} (or a plain string) back into per-language text. */
export function jsonToLangText(v: unknown, prefix = ''): LangText {
  const t = emptyLangText();
  if (typeof v === 'string') { t.en = v; return t; }
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    LANGS.forEach((l) => {
      const val = o[prefix + l] ?? o[l];
      if (typeof val === 'string') t[l] = val;
    });
  }
  return t;
}

export function LangTextField(props: {
  label: string; hint?: string; value: LangText; onChange: (v: LangText) => void;
  multiline?: boolean; rows?: number; required?: Lang[];
}) {
  const { value, onChange } = props;
  return (
    <Field label={props.label} hint={props.hint}>
      <div className="space-y-2">
        {LANGS.map((l) => (
          <div key={l}>
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/40">
              {LANG_NAMES[l]}{props.required?.includes(l) && <span className="text-live-red"> *</span>}
            </span>
            {props.multiline ? (
              <textarea
                value={value[l]}
                onChange={(e) => onChange({ ...value, [l]: e.target.value })}
                rows={props.rows || 3}
                className={textareaCls}
              />
            ) : (
              <Input value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} className={inputCls} />
            )}
          </div>
        ))}
      </div>
    </Field>
  );
}
