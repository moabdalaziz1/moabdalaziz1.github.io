/** Everything he says. Arabic only slips out when something goes wrong. */
export interface Line {
  text: string;
  /** Set for Arabic lines: the deadpan literal translation. */
  translation?: string;
}

export const lines = {
  onAir: { text: 'احنا على الهوا؟', translation: 'Are we on air?' },
  recovered: { text: 'حصل خير.', translation: 'Goodness has occurred.' },
} satisfies Record<string, Line>;
