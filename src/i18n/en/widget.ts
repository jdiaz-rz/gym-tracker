import type { Dict } from '../es';

export const widget: Dict['widget'] = {
  today: 'Today',
  rest: 'Rest day',
  skipped: (name) => `You skipped ${name}`,
  first: (exercise) => `First: ${exercise}`,
  next: (exercise) => `Next: ${exercise}`,
  count: (done, total) => `${done} of ${total} sets`,
  finished: 'Done.',
  then: (when, name) => `${when}: ${name}`,
  nothingNext: 'Nothing in the next few days',
};
