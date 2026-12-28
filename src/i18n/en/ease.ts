// How much weight costs on each machine and copying a variant, in English.
import type { ease as es } from '../es/ease';

const weeks = (n: number) => (n === 1 ? '1 week of yours' : `${n} weeks of yours`);

export const ease: typeof es = {
  title: 'What weight costs here',
  equal: (here, there, name) => `${here} here is like ${there} on ${name}`,
  equalBody: (here, there, name) => `${here} here is like moving ${there} on ${name}, counting your body`,
  equalThere: (there, here, name) => `${there} on ${name} is like ${here} here`,
  each: (load) => `${load} in each hand`,
  here: 'Here',
  on: (name) => `On ${name}`,
  eachHand: ', in each hand',
  withBody: ', counting your body',
  measured: (n) => `Measured with ${weeks(n)}. It adjusts by itself every week you do both.`,
  similar: (n) =>
    `Approximate, with ${weeks(n)}: it’s another movement for the same muscle. It improves every week you do both.`,
  sibling: (n) => `Compared with the other one, with ${weeks(n)}. It adjusts by itself every week you use both.`,
  unknown: (name, canTell) =>
    `To measure it, also use ${name} within the same 4 weeks${canTell ? ', or tell us yourself' : ''}.`,
  tell: 'I’ll say it',
  fixHere: (there, name) => `How much would you load here so it costs the same as ${there} on ${name}?`,
  manual: 'You set this.',
  typical: (name) =>
    `That’s usual for this kind of machine, not yours. To measure it, also do free weights, like ${name}, within the same 4 weeks.`,
  toMeasure: (name, twin) =>
    `To measure it, also do free weights, like ${name}${twin ? ', or use the other machine' : ''}, within the same 4 weeks.`,
  orTwin: 'Using the other machine works too.',
  alone: 'If you use another machine for this exercise, add it as a variant and they get compared by themselves.',
  ranks: 'It counts for your rank like free weights.',
  fix: 'Correct',
  auto: 'Measure by itself',
  fixQuestion: (here, name) => `What does ${here} here feel like on ${name}?`,
  fixBody: 'Count your body weight too.',
  start: (from, set, here) => `From what you did on ${from} (${set}), here it would be about ${here}.`,
  rough: 'It’s approximate: if it feels heavy, go lighter.',
  first: 'First time on this machine: start light.',
  firstMore: 'Once you use both within the same 4 weeks, they get compared.',
  brand: 'Brand',
  brandExample: 'E.g. Technogym',
  optional: '(optional)',
  brandOptional: 'Brand (optional)',
  copyFrom: 'Copy from',
  copyNone: 'None',
  copyNote: 'It brings the equipment, unit, step and 3D drawing. The photo and settings start empty.',
};
