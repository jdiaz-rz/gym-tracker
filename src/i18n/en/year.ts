// Textos del resumen del año, en inglés.
import type { year as es } from '../es/year';

const low = (name: string) => name.toLowerCase();

export const year: typeof es = {
  open: (year) => `See the ${year} recap`,
  of: 'Year recap',
  soFar: 'Year recap, so far',
  nothing: 'That year has no workouts.',
  nothingYet: 'This year has no workouts yet.',
  moreDays: (n, year) => `${n} more than in ${year}`,
  lessDays: (n, year) => `${n} fewer than in ${year}`,
  sameCount: (year) => `Same as in ${year}`,
  records: (n) => (n === 1 ? 'record' : 'records'),
  streak: (n) => (n === 1 ? 'week in a row' : 'weeks in a row'),
  body: 'Your body',
  start: (year) => `Start of ${year}`,
  firstMonth: 'First month',
  now: 'Now',
  end: (year) => `End of ${year}`,
  a11y: (when) => `3D body with the color of each muscle’s rank. ${when}`,
  a11yWork: '3D body with more color where there were more sets',
  noStart: 'The comparison shows up two months after the first workout.',
  noRanks: 'No muscles have a rank yet.',
  sameRanks: 'No muscle changed rank.',
  byWork: 'More red means more sets. With your profile filled in, you get each muscle’s rank and how it changed.',
  noRank: 'No rank',
  fromTo: (from, to) => `From ${low(from)} to ${low(to)}`,
  first: (to) => `First rank: ${low(to)}`,
  moreMuscles: (n) => `See ${n} more`,
  months: 'Month by month',
  seeMonth: (name, days) => `See ${name}: ${days} ${days === 1 ? 'day' : 'days'}`,
  best: (name, days) => `${name} was your best month: ${days} ${days === 1 ? 'day' : 'days'}.`,
  versus: (year) => `Compared with ${year}`,
  sameDate: (date) => `Both years up to ${date}.`,
  risenNote: (year) =>
    `Your best set of the year against ${year}’s or, if you didn’t do it that year, against the first time this year.`,
  noRisen: 'No exercise beat its earlier best set.',
  outings: 'Other sports',
  offer: (year) => `See how ${year} went`,
  offerWhat: 'Your body at the start and at the end, your days and what went up the most.',
  image: (year) => `Year ${year}`,
};
