import type { Ref } from 'react';
import type { Line } from '../data/lines';

/** On Home the stage moves it, so there it starts at the top left corner. */
const MOVED = 'absolute top-0 left-0 max-w-[min(13rem,calc(100%-10rem))] lg:max-w-none lg:*:whitespace-nowrap';

/** What he says. */
export function SpeechBubble({ line, ref, className = MOVED }: { line: Line | null; ref?: Ref<HTMLDivElement>; className?: string }) {
  return (
    <div
      ref={ref}
      className={`pointer-events-none w-max rounded-xl bg-paper px-4 py-2 text-center text-ink shadow-lg ${line ? '' : 'invisible'} ${className}`}
    >
      <p lang={line?.translation ? 'ar' : undefined} dir="auto" className="font-display text-xl leading-tight text-balance">
        {line?.text}
      </p>
      {line?.translation && <p className="text-sm">“{line.translation}”</p>}
    </div>
  );
}
