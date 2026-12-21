// Exercise list, details and new exercise texts in English. Same keys as es/catalog.ts.
import type { Dict } from '../es';

export const catalog: Dict['catalog'] = {
  list: {
    newExercise: 'New exercise',
    title: 'Exercises',
    search: 'Search (e.g. pulldown, preacher)',
    all: 'All',
    variants: (n) => (n === 1 ? '1 variant' : `${n} variants`),
    yours: ' · yours',
  },
  sheet: {
    main: (muscle) => `Main: ${muscle}`,
    also: (muscles) => ` · Also: ${muscles}`,
    variant: 'Variant',
    addVariant: '+ Add variant (another machine, cable…)',
    isDefault: 'default',
    defaultVariant: 'Default variant',
    makeDefault: 'Use as default variant',
    machineUses: 'The machine uses',
    minStep: 'Smallest step',
    minStepA11y: 'Smallest weight step',
    uses: 'Uses',
    twoDumbbells: '2 dumbbells',
    oneDumbbell: '1 dumbbell',
    name: 'Name',
    variantExample: 'E.g. Incline machine 2',
    equipment: 'Equipment',
    unit: 'Machine unit',
    noSets: 'No sets with this variant yet.',
    max: 'Top',
    last: 'Last time',
  },
  new: {
    example: 'E.g. Gironda row',
    muscle: 'Main muscle',
    kind: 'Type',
    kindNote: 'Compound: moves several joints (press, row). Isolation: just one (curl, extension).',
    firstVariant: 'First variant',
    variantName: 'Variant name (optional)',
    save: 'Save exercise',
  },
};
