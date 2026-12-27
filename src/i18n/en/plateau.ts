// When an exercise hasn't improved for weeks.
import type { Dict } from '../es';

export const plateau: Dict['plateau'] = {
  title: (weeks) => `Same for ${weeks} weeks`,
  why: (sessions) => `No progress in ${sessions} workouts.`,
  tryLower: (w) => ` Try dropping to ${w} and building back up little by little.`,
  tryHelp: (w) => ` Try ${w} of help and take it off again little by little.`,
  tryReps: (from, to) => ` Try different reps: from ${from} to ${to}.`,
  lower: (w) => `Drop to ${w}`,
  help: (w) => `Use ${w} of help`,
  reps: (to) => `Change to ${to} reps`,
  notNow: 'Not now',
  lowered: 'Done, you start with that weight.',
  silenced: 'You will see this again in 3 weeks if nothing changes.',
  start: (w) => `Start with ${w}`,
  startLower: 'You dropped the weight to build back up little by little.',
  startReps: 'A rough weight for your new reps. Change it if it feels too easy or too heavy.',
  mark: (weeks) => `Stuck for ${weeks} weeks`,
  many: (n) => `Same for weeks in ${n} exercises`,
  manyText: 'It may be built-up fatigue. A deload week, with fewer sets, helps you recover.',
  manyStart: 'Start the deload',
};
