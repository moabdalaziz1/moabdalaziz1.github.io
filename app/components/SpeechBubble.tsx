import type { Ref } from 'react';
import type { Line } from '../data/lines';

/** What he says. The stage moves it, so it starts at the top left corner. */
export function SpeechBubble({ line, ref }: { line: Line | null; ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      className={`pointer-events-none absolute top-0 left-0 rounded-xl bg-paper px-4 py-2 text-center text-ink shadow-lg ${line ? '' : 'invisible'}`}
    >
      <p lang={line?.translation ? 'ar' : undefined} dir="auto" className="font-display text-xl whitespace-nowrap">
        {line?.text}
      </p>
      {line?.translation && <p className="text-sm whitespace-nowrap">“{line.translation}”</p>}
    </div>
  );
}
