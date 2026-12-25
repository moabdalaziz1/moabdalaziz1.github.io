import { useState } from 'react';
import type { Outfit } from '../scene/body';

const outfits: Record<Outfit, string> = { hoodie: 'Hoodie', plaid: 'Plaid shirt', blazer: 'Blazer' };

/** Outfit buttons for the local test pages. */
export default function LabOutfits({ onDress }: { onDress: (outfit: Outfit) => void }) {
  const [current, setCurrent] = useState<Outfit>('hoodie');
  return (
    <div role="group" aria-label="Outfit" className="mt-4 flex flex-wrap gap-2">
      {(Object.keys(outfits) as Outfit[]).map((outfit) => (
        <button
          key={outfit}
          type="button"
          aria-pressed={outfit === current}
          onClick={() => {
            setCurrent(outfit);
            onDress(outfit);
          }}
          className="rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium aria-pressed:bg-fg aria-pressed:text-bg"
        >
          {outfits[outfit]}
        </button>
      ))}
    </div>
  );
}
