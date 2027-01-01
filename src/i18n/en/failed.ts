// Textos de la pantalla que sale cuando algo falla, en inglés.
import type { failed as es } from '../es/failed';

export const failed: typeof es = {
  screen: {
    title: 'This screen failed',
    text: 'The app is still fine. Try again or carry on somewhere else.',
    safe: 'What you already saved is still here.',
  },
  app: {
    title: 'Fortka can’t continue',
    text: 'If it happens again, close it and open it again. Don’t uninstall it: your data is stored in it.',
    safe: 'Your data isn’t erased.',
  },
  retry: 'Try again',
  goTo: (place) => `Go to ${place}`,
  settingsWhy: 'In Settings you can save a backup of your data.',
  action: {
    title: 'That didn’t work',
    text: 'Check whether it was saved and try again.',
  },
  detail: (why) => `Details: ${why}`,
};
