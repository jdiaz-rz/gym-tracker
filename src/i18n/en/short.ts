// Textos de «Tengo menos», en inglés.
import type { short as es } from '../es/short';

export const short: typeof es = {
  about: (min) => `About ${min} min`,
  left: (min) => `About ${min} min left`,
  open: 'I have less',
  full: 'Full day',
  shortened: 'Short version today',
  title: 'How much time do you have?',
  note: 'Just for today. Weights and rests stay the same.',
  time: 'Time',
  minutes: (n) => `${n} min`,
  result: (min, sets) => `Comes to about ${min} min, ${sets}.`,
  tooShort: (min, sets) => `It doesn’t fit: the shortest is about ${min} min, ${sets}.`,
  fix: 'Tap one to keep it as is.',
  fixed: 'Fixed',
  out: 'Not today',
  apply: 'Do it this way today',
};
