import type { Dict } from '../es';

export const calories: Dict['calories'] = {
  gym: (n) => `About ${n} kcal from training`,
  guessed: 'Based on your sets: you logged them almost together.',
  day: (n) => `With your outing, about ${n} for the day.`,
  about: 'About',
  amount: (n) => `${n} kcal`,
  noWeight: 'Log your weight to see calories',
  settings: {
    group: 'Calories',
    title: 'Approximate calories',
    on: 'The extra you burn by moving, based on your weight. A watch may show more.',
    off: 'Not shown.',
  },
};
