import type { Dict } from '../es';

export const widget: Dict['widget'] = {
  today: 'Today',
  rest: 'Rest day',
  skipped: (name) => `You skipped ${name}`,
  first: (plan) => `First, ${plan}`,
  count: (done, total) => `${done} of ${total} sets`,
  finished: 'Done for today',
  records: (n) => (n === 1 ? 'record' : 'records'),
  open: (exercise) => `Open ${exercise}`,
  then: (when, name) => `${when}: ${name}`,
  nothingNext: 'Nothing in the next few days',
};
