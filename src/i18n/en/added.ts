// Pull-ups and dips with your own weight: measure only the added weight or count the body too.
import type { Dict } from '../es';

export const added: Dict['added'] = {
  measure: 'Measure with',
  scopes: { total: 'With your body', lastre: 'Added weight only' },
  withBody: (w) => `${w} with your body`,
  onlyAdded: (w) => `${w} of added weight`,
  totalNote: 'Adds the body weight you had logged each day and the added weight.',
  yourBody: (w) => `${w} your body`,
  withAdded: (w) => `With ${w} of added weight`,
  none: 'No added weight',
  added: 'Added weight',
  addedNote: 'Shows only the added weight. Estimated strength does count your body and then subtracts it.',
  needsWeight: 'Log your body weight to see your estimated strength: with the added weight alone, the math is wrong.',
  addWeight: 'Log my weight',
  record: 'More added weight or more reps',
  goal: " It's the added weight, without counting your body.",
};
