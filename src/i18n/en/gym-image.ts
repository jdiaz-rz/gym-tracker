// Texts for a workout or month image. Same keys as es/gym-image.ts.
import type { Dict } from '../es';

const low = (name: string) => name.toLowerCase();

export const gymImage: Dict['gymImage'] = {
  create: 'Create image',
  missing: 'There are no sets to make the image.',
  moved: 'Weight moved',
  records: (n) => (n === 1 ? 'Record' : 'Records'),
  bestSets: 'Best set of each exercise',
  more: (n) => `and ${n} more`,
  rankUp: (rank, muscle) => `New rank: ${rank} in ${low(muscle)}`,
  firstRank: (rank, muscle) => `First rank: ${rank} in ${low(muscle)}`,
  body: 'Muscles',
  chips: {
    sets: 'Sets',
    time: 'Time',
    kg: 'Weight moved',
    records: 'Records',
    rank: 'New rank',
    list: 'All exercises',
  },
  note: 'Records and exercises show your weights. Your body weight and discomforts never appear.',
};
