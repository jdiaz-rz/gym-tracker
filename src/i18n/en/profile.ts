// Profile: body weight, goal and level.
import type { Dict } from '../es';

export const profile: Dict['profile'] = {
  title: 'Profile',
  empty: 'Body weight, goal and level',
  weight: 'Body weight',
  weightToday: (unit) => `Your weight today (${unit})`,
  save: "Log today's weight",
  fixToday: "Correct today's weight",
  invalid: 'Enter your weight in numbers, for example 72.5. Also check whether it’s kg or lb.',
  saved: (weight) => `Logged: ${weight}.`,
  noWeights: 'You haven’t logged your weight yet.',
  seeAll: (n) => `See all ${n}`,
  seeLess: 'See fewer',
  remove: 'Delete',
  removeA11y: (date) => `Delete the weight from ${date}`,
  confirmRemove: (weight, date) => `Delete ${weight} from ${date}?`,
  yesRemove: 'Yes, delete',
  goal: 'Goal',
  goals: { fuerza: 'Strength', musculo: 'Build muscle', forma: 'Stay fit' },
  level: 'Level',
  levels: { principiante: 'Beginner', intermedio: 'Intermediate', avanzado: 'Advanced' },
  usedInAi: 'They’re optional. They’re added to the “Create with an AI” instructions. Tap the chosen one to clear it.',
  compare: 'Who to compare your strength with',
  compareWhy:
    'It’s for your ranks and it’s optional. Without choosing who, there are no ranks; without the year, they aren’t adjusted for your age. Tap the chosen one to clear it.',
  sexes: { hombre: 'With men', mujer: 'With women' },
  birthYear: 'Year you were born',
  saveYear: 'Save the year',
  yearInvalid: 'Enter the year with 4 digits, for example 1998. We only keep it for people over 18.',
  yearSaved: 'Year saved.',
  yearRemoved: 'You removed the year.',
  privacy:
    'Everything is optional and is stored only on this phone, in the backups you make and, if you have it turned on, in your Android’s Google backup. You can correct or delete it whenever you want.',
  deleteAll: 'Delete my profile',
  confirmDelete:
    'Delete your goal, your level, who you compare with, your birth year and your whole body weight history? This can’t be undone. Your workouts are kept. Backups you already saved to a file don’t change: delete them separately if you need to.',
  yesDelete: 'Yes, delete my profile',
  deleted: 'You deleted your profile.',
  chartEdit: 'Log or correct my weight',
  moved: (total, body, added) => `Total moved: ${total} (your weight ${body} + added ${added})`,
  movedBody: (total) => `Total moved: ${total} (your weight, nothing added)`,
};
