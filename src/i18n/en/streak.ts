// Textos de la racha de semanas y los logros, en inglés.
import type { achievements as esAchievements, streak as esStreak } from '../es/streak';

const weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);

export const streak: typeof esStreak = {
  title: 'Streak',
  now: (n) => (n === 1 ? 'week in a row' : 'weeks in a row'),
  met: 'This week already counts',
  pausedNow: 'This week is paused',
  best: (n) => `Your best streak: ${weeks(n)}.`,
  bestNow: 'This is your best streak.',
  neutral: (n) =>
    n === 1
      ? 'The gray one was a deload or a pause: it doesn’t add or break the streak.'
      : 'The gray ones were deloads or pauses: they don’t add or break the streak.',
  none: 'It starts counting with your first set.',
  strip: (met, of) => `You met your goal in ${met} of the last ${weeks(of)}`,
  goal: 'Change goal',
  missing: (n) => `${n === 1 ? '1 day' : `${n} days`} to go for this week to count`,
  soFar: (days, goal) => `You’re at ${days} of ${goal}.`,
  goalTitle: 'How many days a week?',
  goalNote: 'Applies from this week on. Earlier weeks stay as they were.',
  goalOf: (n) => (n === 1 ? '1 day' : `${n} days`),
  suggested: 'It fits your routine: one day less, so missing once doesn’t break the streak.',
  better: (n) => `${n} fits your routine: one day less, so missing once doesn’t break the streak.`,
  saveGoal: 'Save goal',
  pause: 'Pause a week',
  pauseTitle: 'Which week do you pause?',
  pauseNote: 'For vacations or when you can’t go. It doesn’t add, but it doesn’t break the streak.',
  week: (from, to) => `${from} to ${to}`,
  which: { antes: 'Last week', esta: 'This week', luego: 'Next week' },
  daysOf: (days, goal) => `${days} of ${goal} days`,
};

const big = (n: number) => n.toLocaleString('en-US');
export const achievements: typeof esAchievements = {
  title: 'Achievements',
  page: 'Streak and achievements',
  count: (n) => (n === 1 ? '1 achievement earned' : `${n} achievements earned`),
  nearest: 'The closest one',
  left: {
    entrenos: (n) => (n === 1 ? '1 workout to go' : `${big(n)} workouts to go`),
    semanas: (n) => (n === 1 ? '1 week to go' : `${big(n)} weeks to go`),
    records: (n) => (n === 1 ? '1 record to go' : `${big(n)} records to go`),
    kilos: (n) => `${big(n)} kg to go`,
    km: (n) => `${big(n)} km to go`,
  },
  kinds: {
    entrenos: 'Workouts',
    semanas: 'Weeks in a row',
    records: 'Records',
    kilos: 'Kilos moved',
    running: 'Kilometers running',
    ciclismo: 'Kilometers cycling',
    caminata: 'Kilometers walking',
  },
  step: (n) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 10_000 ? `${n / 1000}k` : big(n)),
  yourBest: (n) => `Your best: ${big(n)}`,
  detail: (n) => (n === 0 ? 'None yet' : `${n} earned`),
  none: 'They’ll show up here with their date. The first one comes at 10 workouts.',
  names: {
    entrenos: (n) => `${big(n)} workouts`,
    semanas: (n) => `${big(n)} weeks in a row`,
    records: (n) => `${big(n)} records`,
    kilos: (n) => `${big(n)} kg moved`,
    running: (n) => `${big(n)} km running`,
    ciclismo: (n) => `${big(n)} km cycling`,
    caminata: (n) => `${big(n)} km walking`,
  },
  now: (n) => `You’re at ${big(n)}`,
  fresh: 'New achievement',
  withThis: 'With this outing you reached',
};
