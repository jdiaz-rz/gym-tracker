// Textos de «Está ocupada», en inglés.
import type { busy as es } from '../es/busy';

export const busy: typeof es = {
  open: 'It’s taken',
  title: 'While it’s taken',
  note: 'They work the same muscle. Just for today.',
  none: 'There’s no other exercise for this muscle to suggest.',
  loading: 'Looking…',
  each: (variant) => `${variant}, in each hand`,
  last: 'last time',
  approx: 'approximate',
  help: 'of help',
  first: 'First time: start light',
  search: 'Find another',
};
