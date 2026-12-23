import type { Dict } from '@/i18n/es';

export const plates: Dict['plates'] = {
  perSide: (what) => `${what} per side`,
  onlyBar: 'Just the bar',
  lessThanBar: (bar) => `Less than the bar (${bar})`,
  notExact: (near) => `Your plates can't make this exactly: ${near}`,
  or: ' or ',
  bar: (weight) => `${weight} bar`,
  change: 'Change',
  ask: 'How much does this bar weigh? Enter it to see which plates to use',
  show: 'See which plates go on each side',
  title: 'How much does the bar weigh?',
  weight: (unit) => `Bar weight in ${unit}`,
  hint: 'The weight you log should include the bar. If you only log the plates, enter 0.',
  saveKind: (kind) => `Save for all: ${kind}`,
  saveOne: 'Only for this exercise',
  hide: "Don't show plates here",
  settings: {
    bars: 'What each bar weighs',
    unknown: 'Not sure',
    barsHint: "If you leave one empty, I'll ask when you do an exercise with it.",
    plate: (weight) => `${weight} plate`,
    plates: 'Plates your gym has',
    platesHint: "Turn off the ones it doesn't have: only the selected ones are used.",
    detail: (bar, count) => `${bar ? `${bar} bar, ` : ''}${count} ${count === 1 ? 'plate' : 'plates'}`,
  },
};
