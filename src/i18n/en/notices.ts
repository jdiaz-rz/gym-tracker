// Textos de la campana y la pantalla de avisos, en inglés.
import type { notices as es } from '../es/notices';

export const notices: typeof es = {
  title: 'Notices',
  open: (fresh) => (fresh === 0 ? 'Notices' : `Notices, ${fresh} new`),
  fresh: (n) => `${n} new`,
  data: 'Your data',
  none: 'You’re all caught up',
  noneText: 'Anything left to do in any sport shows up here.',
};
