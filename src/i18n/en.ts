// English texts. Same keys as es.ts (the Dict type checks it).
import { added } from './en/added';
import { assisted } from './en/assisted';
import { bodyLog } from './en/bodyLog';
import { calories } from './en/calories';
import { catalog } from './en/catalog';
import { busy } from './en/busy';
import { ease } from './en/ease';
import { common, errors, labels, names } from './en/common';
import { discomfort } from './en/discomfort';
import { image } from './en/image';
import { failed } from './en/failed';
import { record } from './en/record';
import { routeFile } from './en/route-file';
import { body3d } from './en/body3d';
import { ranks } from './en/ranks';
import { intervals } from './en/intervals';
import { machine3d } from './en/machine3d';
import { account } from './en/account';
import { autoBackup } from './en/auto-backup';
import { backupLock } from './en/backup-lock';
import { watch } from './en/watch';
import { gymImage } from './en/gym-image';
import { month } from './en/month';
import { year } from './en/year';
import { drops } from './en/drops';
import { allSports } from './en/all-sports';
import { news } from './en/news';
import { notes } from './en/notes';
import { notices } from './en/notices';
import { plateau } from './en/plateau';
import { widget } from './en/widget';
import { plates } from './en/plates';
import { privacy } from './en/privacy';
import { problem } from './en/problem';
import { profile } from './en/profile';
import { progress } from './en/progress';
import { routines } from './en/routines';
import { session } from './en/session';
import { plan } from './en/plan';
import { short } from './en/short';
import { level } from './en/level';
import { achievements, streak } from './en/streak';
import { sports } from './en/sports';
import { summary } from './en/summary';
import { terms } from './en/terms';
import { today } from './en/today';
import { week } from './en/week';
import { welcome } from './en/welcome';
import type { Dict } from './es';
import { IPHONE } from './device';

const ONLINE = IPHONE ? 'iCloud' : 'Drive';

export const en: Dict = {
  common,
  labels,
  errors,
  names,
  today,
  session,
  week,
  welcome,
  routines,
  progress,
  privacy,
  problem,
  terms,
  profile,
  discomfort,
  assisted,
  calories,
  added,
  image,
  record,
  routeFile,
  body3d,
  ranks,
  machine3d,
  gymImage,
  intervals,
  bodyLog,
  month,
  year,
  drops,
  widget,
  allSports,
  plateau,
  failed,
  account,
  autoBackup,
  backupLock,
  watch,
  plates,
  plan,
  sports,
  summary,
  catalog,
  ease,
  busy,
  news,
  notes,
  notices,
  short,
  streak,
  level,
  achievements,
  dayEdit: {
    swapNoWeekday: (name) => `${name} is left without a weekday.`,
    swapTo: (name, to) => `${name} moves ${to}.`,
  },
  tabs: { today: 'Today', week: 'Week', routines: 'Routines', progress: 'Progress', exercises: 'Exercises' },
  titles: {
    indication: 'New instruction',
    settings: 'Settings',
    changeDay: 'Change day',
    editToday: 'Edit today',
    editDay: 'Edit day',
    editRoutine: 'Edit routine',
    myRoutines: 'My routines',
    useSavedDay: 'Do a saved day',
    calendar: 'Calendar',
    goal: 'Goal',
    drawing: '3D drawing',
    newExercise: 'New exercise',
    aiRoutine: 'Create with an AI',
  },
  settings: {
    missing: 'This section doesn’t exist.',
    sections: {
      perfil: 'Profile',
      molestias: 'Discomfort',
      descanso: 'Rest',
      avisos: 'Alerts',
      descarga: 'Deload',
      discos: 'Bars and plates',
      reloj: 'Your watch',
      cuerpo: 'Measurements and photos',
      datos: 'Your data',
      cuenta: 'Account',
    },
    theme: {
      title: 'Appearance',
      names: { auto: 'Automatic', claro: 'Light', oscuro: 'Dark' },
      hint: 'Automatic uses your phone’s theme.',
    },
    groups: {
      training: 'Training',
      alerts: 'Alerts and watch',
      advance: 'Your progress',
      look: 'How the app looks',
      data: 'Your data',
      help: 'Help',
      calendar: 'Calendar',
      machines3d: 'Exercises in 3D',
      language: 'Language',
      backup: 'Backup',
    },
    state: { yes: 'Yes', some: 'Some', no: 'No', noBackup: 'Missing' },
    detail: {
      restAuto: 'Starts when you save a set',
      restManual: 'Starts when you tap “Rest”',
    },
    language: {
      auto: 'Automatic',
      hint: 'Automatic uses your phone’s language. Names you wrote yourself aren’t translated.',
    },
    rest: {
      normal: 'Normal rest',
      less: 'Take off 15 seconds',
      more: 'Add 15 seconds',
      normalHint: 'Used for every exercise that doesn’t have its own time.',
      when: 'When does it start?',
      auto: 'Automatic',
      manual: 'Manual',
      autoHint: 'Starts by itself when you save a set. The “Rest” button is still next to your sets.',
      manualHint: 'Starts when you tap “Rest”, next to your sets.',
      perExercise:
        'To give an exercise its own time, edit its day in My routines. On the sets sheet, − and + change it for today only.',
    },
    suggest: {
      title: 'Fill in the suggested weight',
      on: 'Sets already bring it; you can change it.',
      off: 'Sets bring last time’s weight and you see the tip.',
    },
    today: {
      title: 'Ask if a change today goes to the routine',
      on: 'With “Also in my routine” it stays that way.',
      off: 'They count for today only. In Edit today you can move them all.',
    },
    alerts: {
      row: 'Alerts and widget',
      detail: 'Rest, outings and home screen',
      now: 'now',
      looks: 'This is how an alert looks.',
      sample: { exerciseName: 'Chest press', set: 3, of: 3, load: '60 kg', reps: '8 to 10 reps' },
      groups: {
        rest: 'Rest',
        outings: 'Outings',
        reminders: 'Reminders',
        inside: 'Inside the app',
        home: 'Home screen',
      },
      widget: 'Add a widget',
      widgetHint: 'What’s due today, without opening the app',
      widgetByHand:
        'There’s a widget with what’s due today: touch and hold the Home Screen, tap “Edit”, then “Add Widget”, and search for Fortka.',
      warn: '10 seconds before',
      warnHint: 'So you can get ready.',
      end: 'When it ends',
      endHint: IPHONE ? 'It rings, or vibrates if the phone is on silent.' : 'It vibrates even on silent.',
      live: 'Countdown on the lock screen',
      liveHint: IPHONE ? 'And in the island, if your iPhone has one.' : 'You see it without unlocking the phone.',
      split: 'Every kilometer',
      splitHint: IPHONE
        ? 'It says how long it took. On the bike, every 5 km.'
        : 'It vibrates and says how long it took. On the bike, every 5 km.',
      voice: 'Say it out loud',
      voiceHint: IPHONE
        ? 'The music gets quieter while it speaks. You hear it even on silent.'
        : 'The music gets quieter while it speaks.',
      arrive: 'Reaching today’s plan',
      arriveHint: 'When you complete what was planned.',
      reminderHint: 'On outing days',
      reminderOff: 'No',
      month: 'Monthly and yearly recap',
      monthHint: 'A notice in the bell during the first days of the month and, in January, one for the year.',
      offTitle: 'Alerts are off',
      offText: IPHONE
        ? 'Your phone doesn’t let Fortka alert you. It will only vibrate with the app open.'
        : 'Your phone doesn’t let Fortka alert you. Rest still vibrates, but you won’t see anything on the lock screen.',
      allow: 'Allow alerts',
      web: 'In the browser there are no alerts with the app closed; on the phone there are.',
      test: 'Test an alert',
      sent: 'It arrives in 10 seconds. Lock your phone and wait.',
      denied: 'Notifications are off. Turn them on for this app in your phone’s settings.',
      screenOn:
        'To have the screen turn on with the alert, look in your phone’s settings for “Wake screen” or “Turn on screen for notifications” (the name depends on the brand).',
    },
    calendar: {
      simple: 'Only trained and rest',
      simpleOn: 'Partly done days count as trained and skipped days as rest.',
      simpleOff: 'Complete, partial, skipped and rest days look different.',
      small: 'Small month in Progress',
      smallHint: 'You can also change it on the calendar.',
    },
  },
  backup: {
    row: 'Automatic, with a password or by hand',
    none: 'You don’t have any backup',
    noneWhy: 'If you lose your phone, you lose everything you logged.',
    lastIn: (place) => `The last one, in “${place}”`,
    lastByHand: 'The last one made',
    here: (ago) =>
      `It’s on this same phone. Save another one off it: ${ago ? `the last one was ${ago}` : 'you don’t have any yet'}.`,
    send: `Send to ${ONLINE} or email`,
    byHand: 'By hand',
    exportHint: `To ${ONLINE}, to your email or to the phone`,
    importHint: 'Compares it with what you have before changing anything',
    cloud: 'Cloud copy',
    cloudHint: 'Sign in and it comes back on another phone',
    export: 'Export a backup',
    where: 'Where do you save it?',
    onDevice: 'On the phone',
    onDeviceIn: (folder) => `On the phone (${folder})`,
    share: `Share (${ONLINE}, email…)`,
    folderHint: `If you lose your phone, only the ${ONLINE} or email backup saves you.`,
    firstTime: 'The first time, choose Documents and tap “Use this folder” and “Allow”.',
    changeFolder: 'Change folder',
    import: 'Import a backup',
    downloaded: (name) => `${name} was downloaded. Upload it to ${ONLINE} or your email.`,
    savedIn: (folder, file) => `Saved in ${folder}: ${file}.`,
    ready: `Backup ready. Save it to ${ONLINE} or your email.`,
    imported: 'Done: you now have the backup’s data. You can undo it below.',
    undone: 'Done: you’re back to your previous data.',
    copyOf: (date) => `Backup from ${date}`,
    lastSession: (date) => `The last session is from ${date}.`,
    yours: 'What you have',
    theCopy: 'The backup',
    counts: {
      sets: (n) => (n === 1 ? 'set' : 'sets'),
      sessions: (n) => (n === 1 ? 'session' : 'sessions'),
      goals: (n) => (n === 1 ? 'goal' : 'goals'),
      photos: (n) => (n === 1 ? 'machine photo' : 'machine photos'),
      outings: (n) => (n === 1 ? 'outing' : 'outings'),
      measures: (n) => (n === 1 ? 'measurement' : 'measurements'),
    },
    replacesAll: (web) => `Replaces everything on this ${web ? 'browser' : 'phone'}. You can undo it.`,
    replace: 'Replace my data',
    undoAgain: 'Tap again to undo',
    undo: (date) => `Undo import (${date})`,
    reminderTitle: 'Back up your data',
    reminderLast: (ago) => `The last one was ${ago} and you’ve logged more since then.`,
    reminderNone: 'You don’t have any backup of what you’ve logged yet.',
    reminderWhy: 'If you lose your phone or the app is deleted, the backup brings them back.',
    reminderDo: 'Back up',
    reminderDone: 'Backup ready',
    reminderKeep: `Keep it off your phone: in ${ONLINE} or your email.`,
    reminderAgain: (day) => `I’ll remind you on ${day}.`,
    close: 'Close',
    folders: { Download: 'Downloads', Documents: 'Documents' },
    chosenFolder: 'the chosen folder',
    noShare: 'This phone can’t share files.',
    shareTitle: 'Save the backup',
    cantRead: `the file couldn’t be read. Save it to your phone first (${IPHONE ? 'Files' : 'Downloads'}) and pick it from there.`,
    noCamera: 'the app isn’t allowed to use the camera. Allow it in your phone settings.',
    photoFailed: 'the photo couldn’t be prepared.',
    notNow: 'Not now',
  },
};
