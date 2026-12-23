// Texts for the 3D body in Progress. Same keys as es/body3d.ts.
import type { Dict } from '../es';

const sets = (n: number) => (n === 1 ? '1 set' : `${n} sets`);

export const body3d: Dict['body3d'] = {
  title: 'Your body',
  hint: 'Sets from the last 7 days. Turn it with your finger and tap a muscle to see the details.',
  hintFlat: 'Sets from the last 7 days. Tap a muscle to see the details.',
  views: { plano: '2D', dibujo: '3D' },
  a11y: 'Your body, with each muscle colored by its sets from the last 7 days',
  seeBack: 'See back',
  seeFront: 'See front',
  levels: { 0: 'None', 1: '1 to 4 sets', 2: '5 to 9', 3: '10 or more' },
  show: 'See your body in 3D',
  closedApp: 'We turned it off because the app closed while showing a 3D drawing. You can try again.',
  lastDays: 'Sets from the last 7 days.',
  sets: (direct, support) =>
    direct + support === 0
      ? 'No sets'
      : support === 0
        ? sets(direct)
        : direct === 0
          ? `${sets(support)} as support`
          : `${sets(direct)} and ${support} as support`,
  exercises: 'See exercises',
  exercisesLabel: 'See exercises for this muscle',
};
