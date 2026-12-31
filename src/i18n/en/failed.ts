// Textos de la pantalla que sale cuando algo falla, en inglés.
import type { failed as es } from '../es/failed';

export const failed: typeof es = {
  title: 'Something went wrong',
  screen: 'This screen couldn’t be shown. What you already saved is still on this phone.',
  app: 'The app can’t continue, but your data isn’t erased. Don’t uninstall it: your data is stored in it.',
  appNext: 'If it happens again, close the app and open it again.',
  retry: 'Try again',
  home: 'Go to the start',
  settings: 'Go to Settings',
  settingsWhy: 'In Settings you can save a backup of your data.',
  detail: (why) => `Details: ${why}`,
};
