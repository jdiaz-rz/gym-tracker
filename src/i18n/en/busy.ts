// Textos de «Está ocupada», en inglés.
import type { busy as es } from '../es/busy';

export const busy: typeof es = {
  open: 'It’s taken',
  title: 'While it’s taken',
  note: 'Whatever you pick is just for today.',
  orElse: 'Or do one that works the same muscle',
  only: 'Do one that works the same muscle',
  none: 'There’s no other exercise for this muscle to suggest.',
  loading: 'Looking…',
  each: (variant) => `${variant}, in each hand`,
  last: 'last time',
  approx: 'approximate',
  help: 'of help',
  first: 'First time: start light',
  search: 'Find another',
  later: 'Leave it for later',
  laterNote: (name) => `Go on with ${name} and come back.`,
  moved: (name) => `${name} moved to later`,
  movedNote: 'Just for today.',
};
