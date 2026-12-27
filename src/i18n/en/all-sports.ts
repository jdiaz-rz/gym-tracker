import type { Dict } from '../es';

export const allSports: Dict['allSports'] = {
  name: 'All',
  menuDetail: (days) => `${days === 1 ? '1 active day' : `${days} active days`} this week`,
  week: 'This week',
  rest: 'Rest',
  workout: 'Workout',
  month: 'Your month',
  activeDays: (n) => (n === 1 ? '1 active day' : `${n} active days`),
  see: (date, sports) => `See ${date}: ${sports}`,
  dayNote: 'Tap a day to see what you did.',
  rows: { days: 'Active days', minutes: 'Time', kcal: 'Calories, approx.', kg: 'Kilos moved', meters: 'Distance' },
  nothing: 'Nothing logged that month.',
  nothingYet: 'Nothing logged this month yet.',
  noneBefore: (name) => `There was nothing in ${name} to compare with.`,
  bySport: 'By sport',
  workouts: (n) => (n === 1 ? '1 workout' : `${n} workouts`),
  open: (name) => `Go to ${name}`,
};
