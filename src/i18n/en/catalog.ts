// Exercise list, details and new exercise texts in English. Same keys as es/catalog.ts.
import type { Dict } from '../es';

export const catalog: Dict['catalog'] = {
  list: {
    newExercise: 'New exercise',
    title: 'Exercises',
    search: 'Search (e.g. pulldown, preacher)',
    all: 'All',
    variants: (n) => (n === 1 ? '1 variant' : `${n} variants`),
    yours: ', yours',
    clearMuscle: (muscle) => `Remove ${muscle} and show all`,
  },
  sheet: {
    main: (muscle) => `Main: ${muscle}`,
    also: (muscles) => `Also: ${muscles}`,
    yours: 'You created it',
    addVariant: 'Add variant (another machine, cable…)',
    addVariantTitle: 'Add variant',
    isDefault: 'Default',
    other: 'Another variant',
    defaultVariant: 'Default variant',
    makeDefault: 'Use as default variant',
    machineData: 'Machine details',
    variantData: 'Variant details',
    steps: (n) => `in steps of ${n}`,
    machineUses: 'The machine uses',
    weightIn: 'The weight is in',
    minStep: 'Smallest step',
    minStepA11y: 'Smallest weight step',
    lowerStep: 'Lower the step',
    raiseStep: 'Raise the step',
    uses: 'Uses',
    twoDumbbells: '2 dumbbells',
    oneDumbbell: '1 dumbbell',
    name: 'Name',
    variantExample: 'E.g. Incline machine 2',
    equipment: 'Equipment',
    unit: 'Machine unit',
    noSets: 'No sets with this variant yet.',
    last: 'Last time',
  },
  rename: {
    exercise: 'Exercise name',
    variant: 'Variant name',
    change: 'Rename',
    exerciseA11y: 'Rename the exercise',
    variantA11y: 'Rename the variant',
    useOriginal: (name) => `Back to “${name}”`,
    taken: 'There’s already another one with that name.',
    nowHelps:
      'With “assisted” in the name, the app counts the weight as help: less weight is better. Your records for this variant are counted that way.',
    noLongerHelps:
      'Without “assisted” in the name, the app stops counting the weight as help: more weight will be better in your records for this variant.',
  },
  removeVariant: {
    button: 'Delete variant',
    noMore: 'You can’t choose it anymore.',
    losesGoal: 'It has no logged sets: it’s deleted completely, with its goal.',
  },
  remove: {
    button: 'Delete exercise',
    confirm: (name) => `Delete “${name}”?`,
    loses: (days) =>
      days
        ? `the exercise from your list and from ${days === 1 ? '1 routine day' : `${days} routine days`}.`
        : 'the exercise from your list.',
    keepsHistory: (sets) => `${sets === 1 ? 'your set' : `your ${sets} sets`}, records and goals, in your history.`,
    noHistory: 'It has no logged sets: it’s deleted completely.',
    yes: 'Yes, delete',
  },
  new: {
    example: 'E.g. Gironda row',
    muscle: 'Main muscle',
    pickMuscle: 'Pick the muscle',
    kind: 'Type',
    kindNote: 'Compound: moves several joints (press, row). Isolation: just one (curl, extension).',
    firstVariant: 'First variant',
    variantName: 'Variant name (optional)',
    save: 'Save exercise',
  },
};
