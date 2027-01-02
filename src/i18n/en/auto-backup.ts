// Texts for the automatic backup. Same keys as es/auto-backup.ts.
import { IPHONE } from '../device';
import type { Dict } from '../es';

export const autoBackup: Dict['autoBackup'] = {
  title: 'Automatic backup',
  on: 'When you leave the app, if something changed. The last 5 days are kept.',
  off: 'Saves one by itself when you leave the app.',
  privacy: `The backup has your weight, discomforts${IPHONE ? ' and routes' : ', routes and watch data'}. Without a password, anyone who has the file can read it.`,
  folder: 'Folder',
  downloads: IPHONE ? '' : 'Downloads > Fortka',
  pick: {
    title: 'Choose where it’s saved',
    text: 'Your iPhone opens a list of folders. Do this:',
    steps: [
      { title: 'Tap “Browse”', text: 'It opens on “Recents”, which is almost always empty.' },
      { title: 'Go into iCloud Drive', text: 'It survives even if you lose your iPhone. “On My iPhone” works too.' },
      { title: 'Tap “Open”', text: 'Fortka creates its folder there.' },
    ],
    note: 'In iCloud Drive it stays in your Apple account, and Apple may store it in other countries. Whoever made the app doesn’t receive it.',
    go: 'Choose folder',
  },
  onPhone: 'On My iPhone',
  moved: 'The next ones go to the new folder. Earlier ones stay in the previous one.',
  lockTip: 'A password is a good idea: the backup has your weight, discomforts and routes.',
  otherFolder: 'Choose another folder',
  noFolder: 'That folder can’t be used. Try another one.',
  notErased: 'Some automatic backups are left',
  notErasedHow: (path) =>
    `Everything in the app was erased, but your iPhone didn’t allow erasing the backups. Delete them in Files, in “${path}”.`,
  understood: 'Got it',
  when: (ago, time) => `${ago}, ${time}`,
  ask: 'Save a backup by itself?',
  askDetail: 'You have no automatic ones yet',
  askWhat: `When you leave the app, a backup of your data is saved in ${IPHONE ? 'the folder you choose' : 'Downloads > Fortka, without using the internet'}. The last 5 days with changes are kept.`,
  yes: IPHONE ? 'Choose folder' : 'Yes, save it',
  no: 'No, thanks',
  done: 'Automatic backup is on',
  doneWhere: IPHONE
    ? 'The first one is already in the folder you chose, inside Fortka.'
    : 'The first one is already in Downloads > Fortka.',
  doneLater: 'You can turn it off in Settings, Backup.',
  declinedTitle: 'No automatic backup',
  declined: 'You can turn it on any time in Settings, Backup.',
  failed: 'The automatic backup was not saved',
  failedDetail: 'Your data is still in the app',
  failedWhy: IPHONE
    ? 'Check that your iPhone has free space and that the folder is still there, or choose another one.'
    : 'Check that your phone has free space and try again.',
  retry: 'Try again',
  outside: 'Save a backup off your phone',
  outsideLast: (ago) => `The last one you shared was ${ago}.`,
  outsideNone: 'The automatic backup is on this same phone.',
  outsideWhy: 'If you lose it or it breaks, only a copy online or in your email will save you.',
};
