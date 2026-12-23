// English texts. Same keys as es.ts (the Dict type checks it).
import { added } from './en/added';
import { assisted } from './en/assisted';
import { catalog } from './en/catalog';
import { common, errors, labels, names } from './en/common';
import { discomfort } from './en/discomfort';
import { gps } from './en/gps';
import { body3d } from './en/body3d';
import { ranks } from './en/ranks';
import { machine3d } from './en/machine3d';
import { plates } from './en/plates';
import { profile } from './en/profile';
import { progress } from './en/progress';
import { routines } from './en/routines';
import { session } from './en/session';
import { sports } from './en/sports';
import { today } from './en/today';
import { week } from './en/week';
import type { Dict } from './es';

export const en: Dict = {
  common,
  labels,
  errors,
  names,
  today,
  session,
  week,
  routines,
  progress,
  profile,
  discomfort,
  assisted,
  added,
  gps,
  body3d,
  ranks,
  machine3d,
  plates,
  sports,
  catalog,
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
    newExercise: 'New exercise',
    aiRoutine: 'Create with an AI',
  },
  settings: {
    missing: "This section doesn't exist.",
    sections: {
      perfil: 'Profile',
      molestias: 'Discomfort',
      idioma: 'Language',
      descanso: 'Rest',
      sugerencia: 'Weight suggestion',
      'cambios-hoy': "Today's changes",
      calendario: 'Calendar',
      avisos: 'Alerts',
      descarga: 'Deload',
      'maquinas-3d': '3D machines',
      discos: 'Bars and plates',
      copia: 'Backup',
      'prueba-gps': 'GPS test',
    },
    detail: {
      machines3dBoth: 'On the exercise page and the set sheet',
      machines3dOpen: 'Only on the exercise page',
      machines3dSheet: 'Only on the set sheet',
      machines3dTap: 'Only when tapped',
      restAuto: 'Starts when you save a set',
      restManual: 'Starts when you tap “Rest”',
      suggestPrefill: 'Fills in the suggested weight',
      suggestTip: 'Only shows the tip',
      todayAsk: 'Asks if they go to the routine',
      todayOnly: 'Today only, without asking',
      calendarSimple: 'Only trained and rest',
      calendarAll: 'All colors',
      alerts: 'Rest vibration and notification',
      lastBackup: (ago) => `Last backup: ${ago}`,
      noBackup: "You haven't made a backup yet",
    },
    language: {
      auto: (name) => `Automatic (${name})`,
      hint: "Automatic uses your phone's language. Names you wrote yourself aren't translated.",
    },
    rest: {
      normal: 'Normal rest',
      normalHint: "Used for every exercise that doesn't have its own time.",
      when: 'When does it start?',
      auto: 'Automatic',
      manual: 'Manual',
      autoHint: 'Starts by itself when you save a set. The “Rest” button is still next to your sets.',
      manualHint: 'Starts when you tap “Rest”, next to your sets.',
      perExercise:
        'To give an exercise its own time, edit its day in My routines. On the sets sheet, − and + change it for today only.',
    },
    suggest: {
      title: 'When it’s time to go up or down',
      prefill: 'Fill in the suggested weight',
      tip: 'Only show the tip',
      tipHint: 'Sets bring last time’s weight; the tip has a “Use” button.',
      prefillHint: 'Sets already bring the suggested weight; change it with the arrows.',
    },
    today: {
      title: "When changing today's workout",
      ask: 'Ask if it goes to the routine',
      only: 'Today only, without asking',
      onlyHint: 'Changes stay for today only. In Edit today you can move them all to your routine.',
      askHint: 'After each change you can tap “Also in my routine” to keep it that way.',
    },
    alerts: {
      intro:
        'Ten seconds before the end the phone gives a short vibration, and a long one when it ends. With the app closed or the phone locked, a notification arrives.',
      web: 'In the browser there are no alerts with the app closed; on the phone there are.',
      test: 'Test alert (arrives in 10 s)',
      sent: 'Lock your phone now and wait for the alert.',
      denied: "Notifications are off. Turn them on for this app in your phone's settings.",
      screenOn:
        "To have the screen turn on with the alert, look in your phone's settings for “Wake screen” or “Turn on screen for notifications” (the name depends on the brand).",
    },
    calendar: {
      colors: 'Colors',
      all: 'All',
      simple: 'Only trained and rest',
      simpleHint: 'Partly done days count as trained and skipped days as rest.',
      allHint: 'Complete, partial, skipped and rest days look different.',
      month: 'The month in Progress',
      big: 'Large',
      small: 'Small',
      monthHint: 'You can also change it on the calendar itself.',
    },
  },
  backup: {
    onlyHere: (web) =>
      `Your data is stored on this ${web ? 'browser' : 'phone'}. Save a backup to Drive or your email so you don't lose it.`,
    export: 'Export backup',
    where: 'Where do you save it?',
    onDevice: 'On the phone',
    onDeviceIn: (folder) => `On the phone (${folder})`,
    share: 'Share (Drive, email…)',
    folderHint: 'If you lose your phone, only the Drive or email backup saves you.',
    firstTime: 'The first time, choose Documents and tap “Use this folder” and “Allow”.',
    changeFolder: 'Change folder',
    import: 'Import a backup',
    downloaded: (name) => `${name} was downloaded. Upload it to Drive or your email.`,
    savedIn: (folder, file) => `Saved in ${folder}: ${file}.`,
    ready: 'Backup ready. Save it to Drive or your email.',
    imported: 'Done: you now have the backup’s data. You can undo it below.',
    undone: 'Done: you’re back to your previous data.',
    copyOf: (date) => `Backup from ${date}`,
    summary: (sets, sessions) =>
      `${sets} ${sets === 1 ? 'set' : 'sets'} in ${sessions} ${sessions === 1 ? 'session' : 'sessions'}`,
    lastSession: (date) => ` (the last one on ${date})`,
    goals: (n) => ` · ${n} ${n === 1 ? 'goal' : 'goals'}`,
    photos: (n) => ` · ${n} ${n === 1 ? 'photo' : 'photos'}`,
    outings: (n) => ` · ${n} ${n === 1 ? 'outing' : 'outings'}`,
    replacesAll: (web) => `Replaces everything on this ${web ? 'browser' : 'phone'}. You can undo it.`,
    replace: 'Replace my data',
    undoAgain: 'Tap again to undo',
    undo: (date) => `Undo import (${date})`,
    reminderTitle: 'Back up your data',
    reminderLast: (ago) => `Your last backup was ${ago} and you logged more after it.`,
    reminderNone: "You don't have any backup of what you've logged yet.",
    reminderWhy: 'If you lose your phone or the app is deleted, the backup brings them back.',
    reminderDo: 'Back up',
    reminderDone: (file) => `Backup ready: ${file}. Keep it off your phone (Drive, your email).`,
    folders: { Download: 'Downloads', Documents: 'Documents' },
    chosenFolder: 'the chosen folder',
    noShare: "This phone can't share files.",
    shareTitle: 'Save the backup',
    cantRead: "the file couldn't be read. Save it to your phone first (Downloads) and pick it from there.",
    noCamera: "the app isn't allowed to use the camera. Allow it in your phone settings.",
    photoFailed: "the photo couldn't be prepared.",
    notNow: 'Not now',
  },
};
