/** Small things visitors do that he reacts to, without a word. */
export type Moment = 'morning' | 'night' | 'cv';

let host: ((moment: Moment) => void) | null = null;
const told = new Set<Moment>();

/** Whoever draws him right now answers. Returns a way to stop listening. */
export function onMoment(answer: (moment: Moment) => void) {
  host = answer;
  return () => {
    if (host === answer) host = null;
  };
}

/** He reacts to each one once per visit, except the CV: people who download it twice deserve it. */
export function happen(moment: Moment) {
  if (!host || told.has(moment)) return;
  if (moment !== 'cv') told.add(moment);
  host(moment);
}
