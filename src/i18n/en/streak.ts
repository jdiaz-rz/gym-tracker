// Textos de la racha de semanas y los logros, en inglés.
import type { achievements as esAchievements, streak as esStreak } from '../es/streak';

const weeks = (n: number): string => (n === 1 ? '1 week' : `${n} weeks`);

export const streak: typeof esStreak = {
  title: 'Streak',
  now: (n) => (n === 1 ? 'week in a row' : 'weeks in a row'),
  thisWeek: (days, goal) => `This week: ${days} of ${goal} days`,
  met: (days) => `You’ve met this week’s goal: ${days} ${days === 1 ? 'day' : 'days'}`,
  pausedNow: 'This week is paused',
  best: (n) => `Your best streak: ${weeks(n)}`,
  bestNow: 'This is your best streak',
  neutral: 'Gray ones are deload or paused weeks: they don’t add or break it.',
  none: 'It starts counting with your first set.',
  strip: (met, of) => `You met your goal in ${met} of the last ${weeks(of)}`,
  goal: 'Change goal',
  goalTitle: 'Days per week',
  goalNote: 'Applies from this week on. Earlier weeks stay as they were.',
  goalOf: (n) => (n === 1 ? '1 day' : `${n} days`),
  suggested: (n) => `From your routine, ${n}: one day less, so missing once doesn’t break it.`,
  pause: 'Pause a week',
  pauseTitle: 'Paused weeks',
  pauseNote: 'For vacations or when you can’t go. It doesn’t add, but it doesn’t break the streak.',
  week: (from, to) => `${from} to ${to}`,
  which: { antes: 'Last week', esta: 'This week', luego: 'Next week' },
  daysOf: (days, goal) => `${days} of ${goal} days`,
};

const big = (n: number) => n.toLocaleString('en-US');
export const achievements: typeof esAchievements = {
  title: 'Achievements',
  detail: (n) => (n === 0 ? 'None yet' : `${n} earned`),
  earned: 'Earned',
  next: 'Up next',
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
  bestSoFar: (n) => `The furthest you’ve gone is ${big(n)}`,
  fresh: 'New achievement',
  withThis: 'With this outing you reached',
};
