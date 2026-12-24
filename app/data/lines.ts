/** Everything he says. Arabic only slips out when something goes wrong. */
export interface Line {
  text: string;
  /** Set for Arabic lines: the deadpan literal translation. */
  translation?: string;
}

export const lines = {
  hello: { text: 'You can throw me. I’m vinyl.' },
  onAir: { text: 'احنا على الهوا؟', translation: 'Are we on air?' },
  recovered: { text: 'حصل خير.', translation: 'Goodness has occurred.' },
  morning: { text: 'It’s morning. Who did this?' },
  night: { text: 'يا نهار أبيض!', translation: 'Oh, white day!' },
  back: { text: 'That was not five minutes.' },
  nap: { text: 'خمس دقايق.', translation: 'Five minutes. (Not a unit of time.)' },
  coffee: { text: 'Four is the limit. I set it. I regret it.' },
  cv: { text: 'That’s me, but flat.' },
  scarf: { text: 'Retired fan.' },
} satisfies Record<string, Line>;

/** The tab's title while the visitor is somewhere else. */
export const awayTitle = 'خمس دقايق…';

/** On the Contact form, next to what actually happened. */
export const formLines = {
  sent: 'Breaking news: someone wrote to me.',
  failed: 'Technical difficulties.',
};

/** Under the languages on About. */
export const underPressure = 'Under pressure: Arabic.';

/** The same moments as text, for screen readers and as captions. */
export const results = {
  keyboard: 'He landed on the laptop keyboard. He’s live.',
  cup: 'He’s stuck head first in the coffee cup.',
  chair: 'He’s on the medical chair. It’s sinking slowly.',
};
