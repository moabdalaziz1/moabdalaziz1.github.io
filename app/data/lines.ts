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
} satisfies Record<string, Line>;

/** The same moments as text, for screen readers and as captions. */
export const results = {
  keyboard: 'He landed on the laptop keyboard. He’s live.',
  cup: 'He’s stuck head first in the coffee cup.',
  chair: 'He’s on the medical chair. It’s sinking slowly.',
};
