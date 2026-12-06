'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import type { DiscoverCity } from '@/lib/discover';
import { cn } from '@/lib/utils';

/** Single pill showing the current city; opens a small menu of available cities (?city=<geonameid>). */
export function CitySelector({ cities, activeId, label }: { cities: DiscoverCity[]; activeId: number; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = cities.find((city) => city.id === activeId) || cities[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (cities.length < 2 || !active) return null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-4 pt-6 md:px-8 md:pt-8">
      <div ref={ref} className="relative inline-block">
        <button
          type="button"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 items-center gap-1.5 rounded-full md:h-9 border border-white/[0.12] px-3.5 text-[13px] font-semibold text-white transition hover:border-white/30 active:scale-95"
        >
          <MapPin className="size-3.5 text-[#FF3332]" aria-hidden />
          {active.name}
          <ChevronDown className={cn('size-3.5 text-white/50 transition', open && 'rotate-180')} aria-hidden />
        </button>

        {open && (
          <ul
            role="listbox"
            aria-label={label}
            className="absolute left-0 top-full z-30 mt-2 min-w-[180px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111] p-1 shadow-xl"
          >
            {cities.map((city) => {
              const selected = city.id === active.id;
              return (
                <li key={city.id} role="option" aria-selected={selected}>
                  <Link
                    href={`?city=${city.id}`}
                    scroll={false}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-[14px] md:py-2 md:text-[13px] font-medium transition hover:bg-white/[0.06]',
                      selected ? 'text-white' : 'text-white/60 hover:text-white',
                    )}
                  >
                    {city.name}
                    {selected && <Check className="size-3.5 text-[#FF3332]" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
