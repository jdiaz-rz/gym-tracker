// Texts for a workout or month image. Same keys as es/gym-image.ts.
import type { Dict } from '../es';

const low = (name: string) => name.toLowerCase();

export const gymImage: Dict['gymImage'] = {
  create: 'Create image',
  missing: 'There are no sets to make the image.',
  moved: 'Weight moved',
  records: (n) => (n === 1 ? 'Record' : 'Records'),
  maxTitle: 'Top weight',
  sum: (n) => `Sum of ${n} top weights`,
  total: 'Powerlifting total',
  bestSets: 'Best set of each exercise',
  more: (n) => `and ${n} more`,
  rankUp: (rank, muscle) => `New rank: ${rank} in ${low(muscle)}`,
  firstRank: (rank, muscle) => `First rank: ${rank} in ${low(muscle)}`,
  body: 'Muscles',
  backs: { negro: 'Black', rojo: 'Red', claro: 'Light', transparente: 'None' },
  chips: {
    body: 'Body',
    sets: 'Sets',
    time: 'Time',
    kg: 'Weight moved',
    records: 'Records',
    rank: 'New rank',
    list: 'Best set of each',
    tops: 'Top weight of each',
    sum: 'Sum of top weights',
    total: 'Powerlifting total',
  },
  exercises: 'Exercises',
  picked: (n, all) => (n === all ? `All ${all} are shown` : `${n} of ${all} are shown`),
  pickHint: 'The image only counts the selected ones. Time is for the whole workout.',
  pickHintMonth: 'The image only counts the selected ones. Days and hours are for the whole month.',
  pickHintYear: 'The image only counts the selected ones. Days and hours are for the whole year.',
  choose: 'Choose exercises',
  all: 'Select all',
  none: 'Remove all',
  weight: { title: 'Weight', movidos: 'Weight moved', maximo: 'Top weight' },
  weightHint: {
    movidos: 'Weight times reps, adding up every set.',
    maximo: 'The heaviest weight of each exercise. Assisted machines are left out.',
  },
  note: 'Records and exercises show your weights. Your body weight and discomforts never appear.',
};
