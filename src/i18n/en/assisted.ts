// Assisted machines: the weight is help, so improving means using less.
import type { Dict } from '../es';

export const assisted: Dict['assisted'] = {
  loadHint: 'Load = help from the machine: with less weight you do more of the work',
  suggest: {
    less: (w) => `Lower the help to ${w}`,
    more: (w) => `Raise the help to ${w}`,
    keepNone: 'You already do it without help: try the bodyweight variant.',
    keepOnce: (reps) => `Last time a set fell below ${reps}. If it happens again, I'll suggest more help.`,
    keepIncomplete: (sets, reps) => `To lower the help, do all ${sets} sets reaching ${reps}.`,
    keepWhen: (reps) => `When you reach ${reps} in every set, it's time to lower the help.`,
    deloadLighter: 'Deload week: a bit more help, fewer sets and not to failure.',
    discomfort: 'Because of your discomfort, more help than last time.',
    discomfortKeep: 'Because of your discomfort, don’t lower the help yet.',
  },
  advice: {
    mantener: 'Mild: you can do it, but don’t lower the help. If it grows while you do it, stop.',
    bajar: 'Use more help or swap it for today. If it bothers you more tomorrow than before, use even more.',
  },
  record: (now, before) => `Less help or more reps: ${now} (before ${before})`,
  help: (w) => `${w} of help`,
  least: 'Least help',
  leastOn: (date) => `With the least help · ${date}`,
  chart: 'Help used',
  chartNote: 'The least help you used each day. If the line goes down, you’re improving.',
  chartValue: (w) => `Help ${w}`,
  goal: {
    target: (unit) => `Help you want to get down to (${unit})`,
    lessThan: (w) => `Less than ${w}`,
    howReached: "It's reached when you log a set with that help or less. Enter 0 to do it without help.",
    least: (w) => ` The least you've used here: ${w}.`,
    alreadyDone: 'You already used that help or less: the goal will be reached.',
    needsSet: 'Log a set with this machine first, so we know how much help you start from.',
  },
};
