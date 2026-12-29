import type { Dict } from '../es';
import { IPHONE } from '../device';

export const welcome: Dict['welcome'] = {
  enter: (app) => `${app}, enter`,
  motto: 'Beat yesterday',
  headline: ['Beat', 'yesterday'],
  text: 'Log your sets, see how much you improve on each exercise and always show up with a plan.',
  start: 'Get started',
  haveCopy: 'I have a backup of my data',
  noAccount: 'No account needed. Your data stays on your phone.',
  noAccountWeb: 'No account needed. Your data stays in this browser.',
  step: (n, of) => `Step ${n} of ${of}`,
  skip: 'Skip',
  unit: {
    title: 'What do you weigh in?',
    text: 'It’s for your body weight and for new exercises.',
    names: { kg: 'Kilograms', lb: 'Pounds' },
    note: {
      kg: 'If a machine at your gym is in pounds, change it on its page and the app does the math.',
      lb: 'If a machine at your gym is in kilos, change it on its page and the app does the math.',
    },
    next: { kg: 'Continue with kilos', lb: 'Continue with pounds' },
  },
  routine: {
    title: 'How many days\ndo you train?',
    text: 'We suggest a routine to start with. You can change it later however you like.',
    more: 'See more example routines',
    scratch: 'Build my own from scratch',
    ai: 'Create it with an AI',
    use: 'Use this routine',
    pickMine: (name) => `Back to “${name}”`,
    empty: 'It has no days yet. You can add them later in Routines.',
  },
  you: {
    title: 'A bit\nabout you',
    text: 'Everything is optional. With this we can tell you your rank and give you better suggestions.',
    weight: (unit) => `We use it for your ranks and for pull-ups and dips (${unit})`,
    privacy: `It’s stored only on this phone and, if you have it turned on, in ${IPHONE ? 'your iPhone’s iCloud backup' : 'your Android’s Google backup'}. Change it or delete it in Settings, Profile.`,
    done: 'Done',
  },
  ready: {
    title: 'All set',
    text: 'This is your first week.',
    perWeek: (n) => (n === 1 ? '1 day a week' : `${n} days a week`),
    inOrder: (n) => (n === 1 ? '1 day, in order' : `${n} days, in order`),
    firstDay: 'Your first day',
    today: (day) => `Start today with ${day}`,
    monday: 'Start on Monday',
    nextMonday: 'Start next Monday',
    go: 'Go in',
  },
};
