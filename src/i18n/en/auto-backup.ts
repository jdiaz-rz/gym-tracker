// Texts for the automatic backup. Same keys as es/auto-backup.ts.
import type { Dict } from '../es';

export const autoBackup: Dict['autoBackup'] = {
  title: 'Automatic backup',
  on: 'When you leave the app, if something changed. Downloads > Fortka keeps the last 5 days with changes.',
  off: 'Saves one by itself when you leave the app, in Downloads > Fortka.',
  privacy:
    'It includes your weight, discomforts, machine photos, routes and whatever your watch has measured. Without a password, anyone who has the file can read it.',
  when: (ago, time) => `${ago}, ${time}`,
  ask: 'Save a backup by itself?',
  askDetail: 'You have no automatic ones yet',
  askWhat:
    'When you leave the app, a backup of your data is saved in Downloads > Fortka. It uses no internet and keeps the last 5 days with changes.',
  yes: 'Yes, save it',
  no: 'No, thanks',
  done: 'Automatic backup is on',
  doneWhere: 'The first one is already in Downloads > Fortka.',
  doneLater: 'You can turn it off in Settings, Backup.',
  declinedTitle: 'No automatic backup',
  declined: 'You can turn it on any time in Settings, Backup.',
  failed: 'The automatic backup was not saved',
  failedDetail: 'Your data is still in the app',
  failedWhy: 'Check that your phone has free space and try again.',
  retry: 'Try again',
  outside: 'Save a backup off your phone',
  outsideLast: (ago) => `The last one you shared was ${ago}.`,
  outsideNone: 'The automatic backup is on this same phone.',
  outsideWhy: 'If you lose it or it breaks, only a copy in Drive or your email will save you.',
};
