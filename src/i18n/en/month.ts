// Month summary texts. Same keys as es/month.ts.
import type { Dict } from '../es';

export const month: Dict['month'] = {
  open: (name) => `${name} summary`,
  close: 'Close summary',
  soFar: (year) => `${year}, so far`,
  days: (n) => (n === 1 ? 'day trained' : 'days trained'),
  time: (h, m) => (h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`),
  timeLabel: 'training',
  kgLabel: 'moved',
  nothingYet: 'No workouts this month yet.',
  nothing: 'That month has no workouts.',
  versus: (name) => `Compared with ${name}`,
  sameDays: (day) => (day === 1 ? 'Only day 1 of both months counts.' : `Both months up to day ${day}.`),
  noneBefore: (name) => `There were no workouts in ${name} to compare with.`,
  tooNew: (date) =>
    `You started logging on ${date}. The comparison appears once there is a full month before this one.`,
  rows: { days: 'Days trained', sets: 'Sets', minutes: 'Time', kg: 'Weight moved', records: 'Records' },
  was: (value) => `Before ${value}`,
  more: (value) => `${value} more`,
  less: (value) => `${value} less`,
  same: 'Same',
  risen: 'What went up the most',
  records: (n) => (n === 0 ? 'No records this month.' : n === 1 ? '1 record this month.' : `${n} records this month.`),
  risenNote: (name) =>
    `Your best set of the month against ${name}'s or, if you didn't do it then, against the first time this month.`,
  noRisen: 'No exercise beat its earlier best set.',
  most: 'Muscles with the most sets',
  least: 'With the fewest sets',
  muscles: 'Sets per muscle',
  howCounted: 'Two support sets count as one, and warm-ups do not count.',
  none: (names) => `No sets: ${names}.`,
  outings: 'Outings',
  offer: (name) => `See how ${name} went`,
  offerWhat: 'Your days, your records and what went up the most.',
  offerClose: 'Dismiss this notice',
};
