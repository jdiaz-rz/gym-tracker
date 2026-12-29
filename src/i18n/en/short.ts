// Textos de «Tengo menos», en inglés.
import type { short as es } from '../es/short';

export const short: typeof es = {
  about: (min) => `Takes about ${min} min`,
  left: (min) => `About ${min} min left`,
  open: 'I have less',
  full: 'Full day',
  shortened: 'Short version today',
  title: 'How much time do you have?',
  note: 'Just for today. Your weights and rests stay the same.',
  time: 'Time',
  unit: 'min',
  minutes: (n) => `${n} min`,
  result: (min, sets) => `Comes to about ${min} min, ${sets}`,
  tooShort: (min, sets) => `It doesn’t fit: the shortest is about ${min} min, ${sets}`,
  leftOut: (n) => (n === 1 ? 'You skip 1 exercise today.' : `You skip ${n} exercises today.`),
  fewer: 'You do all of them, with fewer sets.',
  whole: 'There’s time for everything.',
  nothing: 'There’s nothing to shorten today.',
  fix: 'Tap an exercise to keep it as is.',
  fixed: 'Fixed',
  of: (now, sets) => `${now} of ${sets}`,
  out: 'Not today',
  apply: 'Do it this way today',
};
