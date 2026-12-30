import type { privacy as reference } from '../es/privacy';
import { IPHONE } from '../device';

const cloud = IPHONE ? 'your iPhone’s iCloud backup' : 'your Android’s Google backup';
const optional = IPHONE
  ? 'Weight, discomfort, measurements, photos and location are optional.'
  : 'Weight, discomfort, measurements, photos, location and your watch are optional.';

export const privacy: typeof reference = {
  ask: {
    title: 'Your data\nis yours',
    text: 'Fortka has no accounts and no server. Whoever made the app receives nothing you log.',
    points: {
      what: {
        title: 'What it saves',
        text: 'Your routines, sets, outings, goals and notes, and whatever you choose to put in your profile.',
      },
      why: { title: 'What for', text: 'To show your progress and suggest what to do. No ads.' },
      where: { title: 'Where', text: `On this phone, in the backups you make and, if you have it on, in ${cloud}.` },
      apart: { title: 'The most sensitive part is asked separately', text: optional },
      yours: { title: 'You’re in charge', text: 'You can see it, correct it or delete it in Settings, Your data.' },
      training: {
        title: 'You decide how you train',
        text: 'What it suggests is general guidance: it doesn’t replace a doctor or a coach.',
      },
    },
    policy: 'Read the data policy',
    terms: 'Read the terms of use',
    adult: 'By accepting you confirm you are 18 or older, allow this data to be saved and accept the terms of use.',
    accept: 'Accept and continue',
    refuse: 'Don’t accept',
  },
  refused: {
    title: 'Without permission, nothing is saved',
    fresh: 'Without this permission, Fortka can’t save your workouts. Nothing of yours was saved.',
    used: 'Without this permission, Fortka can’t keep saving your workouts. What you already logged is still here: you can take a copy or delete it all.',
    again: 'Read it again',
    copy: 'Take a copy',
  },
  health: {
    title: 'This is about\nyour health',
    text: 'Your weight, your discomfort and your doctor’s instructions are health data. You don’t have to give them: you can use Fortka without them.',
    why: 'They’re used for your ranks, your calories and to warn you about exercises that may bother you.',
    where:
      'They stay in the same places as the rest of your data. Delete them whenever you want in Settings, Your data.',
    already: 'You already have some of this logged. Your permission is needed to keep it.',
    accept: 'Allow and save',
    keep: 'Allow',
    refuse: 'Not now',
    eraseNow: 'No, delete what I logged',
    eraseAsk: 'Delete what you logged about your health?',
    skipped: 'Not saved: your permission for health data is missing.',
  },
  mine: {
    title: 'Your data',
    row: 'What is saved, permissions and delete everything',
    group: 'Privacy and terms',
    intro: 'It’s on this phone and in the backups you make. Whoever made the app doesn’t receive it.',
    stored: 'What is saved',
    kinds: {
      sessions: 'Gym days',
      outings: 'Outings',
      weights: 'Body weight',
      discomforts: 'Discomfort and instructions',
      measures: 'Body measurements',
      photos: 'Body photos',
      watch: 'Workouts from your watch',
    },
    fix: 'Each one is corrected or deleted on its own screen.',
    permissions: 'What you allowed',
    general: 'Saving your workouts',
    healthRow: 'Weight, discomfort and instructions',
    bodyRow: 'Measurements and photos',
    watchRow: 'Your watch',
    since: (date) => `Since ${date}`,
    ended: (date) => `You removed it on ${date}`,
    notGiven: 'Not allowed',
    generalHint: 'To remove it, delete all your data below.',
    withdraw: 'Remove the health permission',
    withdrawAsk: 'Remove the health permission?',
    withdrawLoses: 'all your body weight, your discomfort and professionals’ instructions.',
    withdrawKeeps: 'your workouts, your outings and the rest of your profile.',
    fileNote: 'This can’t be undone. Backups you already saved to a file don’t change: delete them separately.',
    withdrawYes: 'Remove and delete',
    withdrawn: 'You removed the permission and that data was deleted.',
    policy: 'Data policy',
    policyHint: 'Who is responsible, what it’s used for and your rights',
    erase: 'Delete all my data',
    first: {
      title: 'Before deleting, do you want a copy?',
      text: 'With it you can bring everything back. It doesn’t include body photos: to add them, make the copy in Settings, Backup.',
      copy: 'Save a copy',
      go: 'Continue without a copy',
      next: 'Continue',
    },
    sure: {
      title: 'Delete all your data?',
      loses: `your routines, workouts, outings, goals, notes, profile, measurements, photos and permissions${IPHONE ? '' : ', and the automatic backups'}.`,
      keeps: 'the copies you saved yourself.',
      note: `This can’t be undone. The app will be like new. Whatever is already in ${cloud} is changed or deleted from there.`,
      yes: 'Delete everything',
    },
    copied: 'Copy ready. Check that it ended up where you wanted.',
    erasing: 'Deleting…',
  },
  policy: {
    title: 'Data policy',
    version: (n, date) => `Version ${n}, in effect since ${date}`,
    sections: (who, email) => [
      {
        title: 'Who is responsible',
        text: [
          who ? `Fortka is made by ${who}, in Colombia.` : 'Fortka is made by one person in Colombia.',
          email
            ? `For questions or complaints about your data, write to ${email}.`
            : 'This is a test version: for questions or complaints about your data, write to whoever gave you the app.',
        ],
      },
      {
        title: 'What is saved',
        text: [
          'What you log: routines, exercises, sets, goals, notes and photos of the machines.',
          'Your outings: distance, time and route. Your location is only used while you record an outing.',
          'Your profile, if you fill it in: goal, experience, date of birth and who you compare your strength with.',
          'Health and body data, only if you allow it separately: weight, discomfort, instructions, measurements and photos.',
          ...(IPHONE
            ? []
            : ['If you connect your watch: heart rate, calories, distance and steps from your workouts and outings.']),
          'When you gave or removed each permission.',
        ],
      },
      {
        title: 'What for',
        text: [
          'To show your progress, suggest weights and routines, work out your ranks and calories, and alert you about your rest.',
          'It isn’t used for ads, it isn’t sold and no statistics are made with your data.',
        ],
      },
      {
        title: 'Where it is and who sees it',
        text: [
          'On this phone, inside the app. There is no server: whoever made Fortka doesn’t receive it and can’t see it.',
          'In the backups you make. The file has no password: keep it where only you can see it.',
          `If you have it on, in ${cloud}, which ${IPHONE ? 'Apple' : 'Google'} may store in other countries. Body photos don’t go there.`,
          'If you turn on the map, the background comes from OpenFreeMap, in Germany and Finland. It doesn’t receive your route, but it does see which area you’re looking at and your connection’s internet address.',
          'What you share, like an image or the instructions for an AI, goes to whoever you choose.',
        ],
      },
      {
        title: 'The sensitive part is optional',
        text: [
          'Weight, discomfort, instructions, measurements, photos and heart rate are sensitive data. Nobody forces you to give them, and Fortka works without them.',
        ],
      },
      { title: 'Adults only', text: ['Fortka is for people aged 18 or older.'] },
      {
        title: 'For how long',
        text: ['Until you delete it or uninstall the app. The backups you made last until you delete them.'],
      },
      {
        title: 'Your rights',
        text: [
          'You can see, correct, copy and delete your data, and remove each permission, for free and whenever you want, in Settings, Your data. The proof of what you accepted is there too.',
          'If you write with a question, the answer arrives within 10 business days; a complaint, within 15.',
          'If you’re not satisfied with the answer, you can complain to Colombia’s Superintendence of Industry and Commerce.',
        ],
      },
      {
        title: 'If this changes',
        text: [
          'If something important changes, the app shows it to you and asks for your permission again before going on.',
        ],
      },
    ],
  },
};
