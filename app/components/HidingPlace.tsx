import type { ReactNode } from 'react';
import { places, type PlaceId } from '../data/hunt';
import { checkPlace, useHunt } from '../lib/hunt';

const pictures = import.meta.glob<string>('../assets/hunt/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });

/** A place on this page where his phone could be. Only there while somebody helps him look. */
export function HidingPlace({ id, className = '' }: { id: Exclude<PlaceId, 'home' | 'case'>; className?: string }) {
  const { state } = useHunt();
  if (state !== 'on') return null;
  const place = places.find((p) => p.id === id)!;

  return (
    <div className={`w-full max-w-sm ${className}`}>
      <LookButton id={id} label={`Look ${place.where}`} className="block w-full overflow-hidden rounded-sm">
        <img src={pictures[`../assets/hunt/${id}-night.webp`]} alt="" width={720} height={480} loading="lazy" className="hidden w-full dark:block" />
        <img src={pictures[`../assets/hunt/${id}-morning.webp`]} alt="" width={720} height={480} loading="lazy" className="w-full dark:hidden" />
      </LookButton>
    </div>
  );
}

/** A dark place that gets brighter in his light. Pressing it means he looked there. */
export function LookButton({ id, label, className = '', children }: { id: PlaceId; label: string; className?: string; children?: ReactNode }) {
  const { found } = useHunt();
  const checked = found.includes(id);
  const face = 'inline-flex items-center rounded-lg bg-paper font-medium whitespace-nowrap text-ink';
  if (!children) {
    return (
      <button type="button" data-hiding="" onClick={() => checkPlace(id)} className={`min-h-11 px-5 shadow transition-colors hover:bg-[#ffb04a] ${face} ${className}`}>
        {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      data-hiding={checked ? undefined : ''}
      disabled={checked}
      onClick={() => checkPlace(id)}
      className={`hiding-place relative ${className}`}
    >
      {children}
      {!checked && (
        <span className={`absolute bottom-3 left-1/2 min-h-10 -translate-x-1/2 px-4 text-sm ${face}`}>
          {label}
        </span>
      )}
      {checked && <span className="sr-only">{label}: checked</span>}
    </button>
  );
}
