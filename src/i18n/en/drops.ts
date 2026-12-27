import type { Dict } from '../es';

export const drops: Dict['drops'] = {
  start: (set) => `Drop the weight on set ${set}`,
  short: 'Drop the weight',
  finish: 'Finish here',
  name: (n) => `Drop ${n}`,
  of: (n, set) => `Set ${set}, drop ${n}`,
  fix: (n) => `Fix drop ${n}`,
  noRest: 'Take weight off and keep going, no rest.',
  set: 'Set',
  to: 'Dropping to',
  save: (n) => `Save drop ${n}`,
  remove: 'Delete drop',
  then: (text) => `Dropping: ${text}`,
  toggle: 'Finish with a drop set',
  toggleNote: 'On the last set, the app offers to keep going with less weight and no rest.',
  line: 'last one a drop set',
  lastIs: 'It’s the last one: when you finish it, drop the weight and keep going.',
  onToday: (name) => `${name}: the last one is a drop set today`,
  offToday: (name) => `${name}: no drop set today`,
};
