import type { privacy as reference } from '../es/privacy';
import { ACCOUNTS, IPHONE } from '../device';

const cloud = IPHONE ? 'your iPhone’s iCloud backup' : 'your Android’s Google backup';
const cloudShort = IPHONE ? 'iCloud backup' : 'Google backup';
const optional = IPHONE
  ? 'Weight, discomfort, measurements, photos and location are optional.'
  : 'Weight, discomfort, measurements, photos, location and your watch are optional.';

const list = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;

export const privacy: typeof reference = {
  ask: {
    title: 'Your data\nis yours',
    text: ACCOUNTS
      ? 'You don’t need an account to train. Without one, whoever made the app receives nothing you log.'
      : 'Fortka has no accounts and no server. Whoever made the app receives nothing you log.',
    points: {
      what: {
        title: 'It saves what you log',
        text: 'Routines, sets, outings, goals, notes and your profile. To show your progress and suggest what to do. No ads.',
      },
      where: {
        title: 'It stays on this phone',
        text: `Also in the backups you make and, if you have it on, in your ${cloudShort}.${ACCOUNTS ? ' It only goes online if you sign in.' : ''}`,
      },
      cloud: {
        title: 'Your cloud copy stays',
        text: 'It’s in the United States and has your health data, locked with your code. By accepting you allow it to stay. To remove it, delete your account in Settings, Account.',
      },
      apart: { title: 'Sensitive data is asked separately', text: optional },
      training: {
        title: 'You decide how you train',
        text: 'What it suggests is general guidance: it doesn’t replace a doctor or a coach.',
      },
    },
    yours: 'See it, correct it or delete it in Settings, Your data.',
    adult: {
      start: 'By accepting you confirm you are 18 or older, allow this data to be saved and accept the ',
      terms: 'terms of use',
      middle: '. Read the ',
      policy: 'data policy',
      end: ' too.',
    },
    accept: 'Accept and continue',
    refuse: 'Don’t accept',
  },
  refused: {
    title: 'Without permission, nothing is saved',
    fresh: 'Without this permission, Fortka can’t save your workouts. Nothing of yours was saved.',
    used: 'Fortka can’t keep saving your workouts. What you already logged is still here: you can take a copy or delete it all.',
    again: 'Read it again',
    copy: 'Take a copy',
    copyDownloads: 'It goes to Downloads',
    copyShare: 'You choose where to save it',
    eraseHint: 'It offers to save a copy first',
  },
  health: {
    title: 'This is about\nyour health',
    text: 'You don’t have to give it: you can use Fortka without this data.',
    points: {
      what: { title: 'What it is', text: 'Your weight, your discomfort and your doctor’s instructions: health data.' },
      why: {
        title: 'What it’s for',
        text: 'Your ranks, your calories and warning you about exercises that may bother you.',
      },
      where: {
        title: 'Where it stays',
        text: ACCOUNTS
          ? 'On this phone. If you sign in, also in the cloud, locked with your code. Delete it in Settings, Your data.'
          : 'With the rest of your data. Delete it whenever you want in Settings, Your data.',
      },
    },
    already: (weights, discomforts, indications) => {
      const parts = [
        weights ? (weights === 1 ? 'your weight' : `${weights} weights`) : '',
        discomforts ? (discomforts === 1 ? '1 discomfort' : `${discomforts} discomforts`) : '',
        indications ? (indications === 1 ? '1 instruction' : `${indications} instructions`) : '',
      ].filter(Boolean);
      return `You already logged ${list(parts)}. Your permission is needed to keep it.`;
    },
    optional: 'It’s optional: Fortka works without this data.',
    accept: 'Allow and save',
    keep: 'Allow',
    refuse: 'Not now',
    eraseNow: 'No, delete what I logged',
    eraseAsk: 'Delete what you logged about your health?',
    skipped: 'Not saved: your permission for health data is missing.',
  },
  mine: {
    title: 'Your data',
    page: 'Your data and permissions',
    row: 'What is saved and delete everything',
    intro: 'It’s on this phone and in the backups you make. Whoever made the app doesn’t receive it.',
    introCloud: 'It’s on this phone and in the backups you make. It only goes to the cloud if you sign in.',
    stored: 'What is saved',
    kinds: {
      sessions: (n) => (n === 1 ? 'gym day' : 'gym days'),
      outings: (n) => (n === 1 ? 'outing' : 'outings'),
      weights: (n) => (n === 1 ? 'weight' : 'weights'),
      discomforts: (n) => (n === 1 ? 'discomfort' : 'discomforts'),
      indications: (n) => (n === 1 ? 'instruction' : 'instructions'),
      measures: (n) => (n === 1 ? 'measure' : 'measures'),
      photos: (n) => (n === 1 ? 'photo' : 'photos'),
      watch: (n) => (n === 1 ? 'watch workout' : 'watch workouts'),
    },
    fix: 'Tap one to correct it or delete it.',
    permissions: 'What you allowed',
    general: 'Saving your workouts',
    healthRow: 'Weight, discomfort and instructions',
    bodyRow: 'Measurements and photos',
    watchRow: 'Your watch',
    cloudRow: 'Cloud copy',
    since: (date) => `Since ${date}`,
    ended: (date) => `You removed it on ${date}`,
    notGiven: 'Not allowed',
    generalHint: 'Removed by deleting everything.',
    withdrawAsk: 'Remove the health permission?',
    withdrawLoses: 'all your body weight, your discomfort and professionals’ instructions.',
    withdrawKeeps: 'your workouts, your outings and the rest of your profile.',
    fileNote: `This can’t be undone. Backups you already saved to a file don’t change: delete them separately.${ACCOUNTS ? ' If you use the cloud, it’s deleted there with the next copy that uploads.' : ''}`,
    withdrawYes: 'Remove and delete',
    withdrawn: 'Health permission removed',
    withdrawnHint: 'That data was deleted too.',
    policyHint: 'Who is responsible, what it’s used for and your rights',
    erase: 'Delete all my data',
    first: {
      title: 'Before deleting, do you want a copy?',
      text: 'With it you can bring everything back. It doesn’t include body photos: to add them, make it in Settings, Backup.',
      copy: 'Save a copy',
      go: 'Continue without a copy',
      next: 'Continue',
    },
    sure: {
      title: 'Delete all your data?',
      loses: (cloud) =>
        `your routines, workouts, outings, goals, notes, profile, measurements, photos, permissions${cloud ? ', the automatic backups, your account and your copy in the cloud' : ' and the automatic backups'}.`,
      keeps: `the copies you saved yourself${IPHONE ? ' and any automatic ones left in another folder' : ''}.`,
      note: `This can’t be undone: the app will be like new. Whatever is already in your ${cloudShort} is deleted from there.`,
      moving:
        'Just changing phones? Cancel, save your code and sign out in Settings: that way the copy stays in the cloud.',
      cloudStays: {
        otro: 'Another phone uses your copy in the cloud. To delete it, use “Delete my account” on that one.',
        cerrada:
          'Your copy in the cloud isn’t deleted, because you were signed out. To delete it, sign in first in Settings, Account.',
      },
      looking: 'Checking what’s in the cloud…',
      yes: 'Delete everything',
    },
    copied: 'Copy ready. Check that it ended up where you wanted.',
    erasing: 'Deleting…',
    nothingErased: 'Nothing was deleted.',
  },
  legal: {
    title: 'Data and terms',
    row: 'Policy and terms',
    rowHint: 'Who is responsible and what depends on you',
    openAll: 'Open all',
    closeAll: 'Close all',
  },
  policy: {
    title: 'Data policy',
    version: (n, date) => `Version ${n}, in effect since ${date}.`,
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
      ...(ACCOUNTS
        ? [
            {
              title: 'If you sign in to an account',
              text: [
                'It’s optional, and it lets you get your data back on another phone. Without an account, none of this happens.',
                'For the account we keep your email, an internal number, a random number that identifies your phone, when you last used it and which version of this policy you accepted. Google also sends your name and photo, but they aren’t kept.',
                'Part of the copy is open: your workouts, routines and goals, and the date, distance and time of your outings. The server and whoever made Fortka could read it.',
                'The rest is locked with your recovery code: your profile, weight, measurements, discomfort, instructions, notes, routes, watch data and machine photos. Without the code nobody can open it, not even whoever made Fortka.',
                'Your body photos aren’t uploaded.',
                'It’s all in the United States, on the servers of Supabase, a company that stores it on behalf of whoever made Fortka. For security, they also record the internet address and type of phone you sign in from.',
              ],
            },
          ]
        : []),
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
          ACCOUNTS
            ? 'On this phone, inside the app. If you don’t sign in, whoever made Fortka doesn’t receive it and can’t see it.'
            : 'On this phone, inside the app. There is no server: whoever made Fortka doesn’t receive it and can’t see it.',
          'In the backups you make. You can give them a password in Settings; without one, keep the file where only you can see it.',
          `If you have it on, in ${cloud}, which ${IPHONE ? 'Apple' : 'Google'} may store in other countries. Body photos don’t go there.`,
          ...(IPHONE
            ? [
                'If you turn on the automatic backup, in the folder you choose. In iCloud Drive it stays in your Apple account, and Apple may store it in other countries; in another cloud service, that company stores it.',
              ]
            : []),
          'If you turn on the map, the background comes from OpenFreeMap, in Germany and Finland. It doesn’t receive your route, but it does see which area you’re looking at and your connection’s internet address.',
          'What you share, like an image or the instructions for an AI, goes to whoever you choose.',
          ...(email
            ? [
                `If you write to ${email} to report a problem or ask something, your email address and what you wrote arrive. They’re only used to answer you and fix it, and they stay in Gmail, which may store them in other countries.`,
              ]
            : []),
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
        text: [
          'Until you delete it or uninstall the app. The backups you made last until you delete them.',
          ...(email
            ? ['The emails you send, until what you wrote about is solved. You can ask for them to be deleted sooner.']
            : []),
          ...(ACCOUNTS
            ? [
                'Your last 3 copies stay in the cloud until you delete your account in Settings, Account. Uninstalling the app doesn’t delete it. Supabase’s technical logs may last a few days longer.',
                'If you remove the health permission, that data is deleted from the cloud too, with the next copy that uploads.',
              ]
            : []),
        ],
      },
      {
        title: 'Your rights',
        text: [
          'You can see, correct, copy and delete your data, and remove each permission, for free and whenever you want, in Settings, Your data. The proof of what you accepted is there too.',
          ...(ACCOUNTS && email
            ? [`If you lost your phone, write to ${email} from your account’s email to ask for it to be deleted.`]
            : []),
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
