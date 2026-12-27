// Texts for the 3D body in Progress. Same keys as es/body3d.ts.
import type { Dict } from '../es';

const sets = (n: number) => (n === 1 ? '1 set' : `${n} sets`);

export const body3d: Dict['body3d'] = {
  views: { plano: '2D', dibujo: '3D' },
  a11y: 'Your body, with each muscle colored by its sets that week',
  seeBack: 'See back',
  seeFront: 'See front',
  levels: { 0: 'None', 1: '1 to 4 sets', 2: '5 to 9', 3: '10 or more' },
  show: 'See your body in 3D',
  closedApp: 'The 3D was turned off because the app closed while showing it. You can try again.',
  howCounted: 'Monday to Sunday. Two support sets count as one, and warm-ups do not count.',
  countAs: (sets, total) => `${sets}, which count as ${total}`,
  ofPlan: (done, of) => `${done} of ${of}`,
  usual: (n) => `Your average is ${n} a week.`,
  than: { menos: 'Less than usual for you.', igual: 'The usual for you.', mas: 'More than usual for you.' },
  descarga: 'It was a deload week, so it is not compared.',
  sin_entrenar: 'You did not train that week.',
  few: 'It ended below 5 sets. If you want this muscle to grow, doing a few more usually helps.',
  sets: (direct, support) =>
    direct + support === 0
      ? 'No sets'
      : support === 0
        ? sets(direct)
        : direct === 0
          ? `${sets(support)} as support`
          : `${sets(direct)} and ${support} as support`,
  ofAll: (of) => `of ${of} sets`,
  setsWord: (n) => (n === 1 ? 'set' : 'sets'),
  left: (n) => (n === 1 ? '1 workout left.' : `${n} workouts left.`),
  chart: 'Last 8 weeks, by the day each one started. Tap one to see it.',
  planLine: (of) => `The line is what your routine asks for: ${of}.`,
  noSets: (names) => `No sets: ${names}.`,
  exercises: 'See exercises',
  exercisesLabel: 'See exercises for this muscle',
};
