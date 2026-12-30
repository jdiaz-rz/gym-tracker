// Textos del nivel, en inglés.
import type { level as es } from '../es/level';

const points = (n: number): string => (n === 1 ? '1 point' : `${n.toLocaleString('en-US')} points`);

export const level: typeof es = {
  title: 'Level',
  onImage: 'Your level',
  onImageHint: 'Your badge, at the top left',
  name: (n) => `Level ${n}`,
  titles: ['Steady', 'Solid', 'Unstoppable', 'Veteran', 'Legend'],
  titlesHer: ['Steady', 'Solid', 'Unstoppable', 'Veteran', 'Legend'],
  left: (n, next) => `${points(n)} to level\u00a0${next}`,
  points: (n) => `${points(n)} left`,
  to: (next) => `to level\u00a0${next}`,
  edge: (title, n) => `The edge lights up with each level. At ${n} it changes and you become ${title}.`,
  nextWin: 'Next up',
  forImages: 'For your images',
  forBadge: 'Your badge changes',
  up: (n) => `You reached level\u00a0${n}`,
  won: {
    body: (color) => `You earned ${color.toLowerCase()} muscles for your images`,
    back: (name, tone) => `You earned the ${name.toLowerCase()} background in ${tone.toLowerCase()} for your images`,
    figure: (tone) => `You earned the ${tone.toLowerCase()} body for your images`,
    badge: (title) => `You are now ${title}`,
  },
  now: 'You are now',
  trained: (months, weeks) => {
    const m = months === 1 ? '1 month' : `${months} months`;
    const w = weeks === 1 ? '1 week' : `${weeks} weeks`;
    return `${months && weeks ? `${m} and ${w}` : months ? m : w} of training`;
  },
  training: (trained) => `You’ve done ${trained}.`,
  imageBack: 'Shield',
  changed: 'Your badge changed.',
  go: 'Continue',
  week: 'This week',
  plus: (n) => `+${n}`,
  how: 'How it adds up',
  gains: {
    gym: 'Gym day',
    salida: 'Day with an outing',
    semana: 'Meeting your goal',
    logro: 'Earning an achievement',
  },
  each: (n, weekly) => `${n} points each${weekly ? ' week' : ''}`,
  days: (n) => (n === 1 ? '1 day' : `${n} days`),
  missing: (n) => (n === 1 ? '1 day to go' : `${n} days to go`),
  none: 'none',
  met: 'met',
  achieved: (n) => (n === 1 ? '1 achievement' : `${n} achievements`),
  rules: (days) =>
    `Up to ${days} days a week count, in any sport. More sets don’t give more, and resting never takes points away.`,
  tints: { azul: 'Blue', naranja: 'Orange', violeta: 'Violet', verde: 'Green' },
  locked: (name, n) => `${name}, earned at level\u00a0${n}`,
  rewardsTitle: 'What you earn',
  rewards: {
    body: (color) => `${color} muscles`,
    back: (name, tone) => `${name} background in ${tone.toLowerCase()}`,
    figure: (tone) => `${tone} body`,
    badge: (title) => `Badge and title “${title}”`,
  },
  start: 'To begin with',
  range: (from, to) => `Levels ${from} to ${to}`,
  since: (n) => `From level\u00a0${n}`,
  yours: 'It’s yours',
  levelsLeft: (n) => (n === 1 ? '1 level to go' : `${n} levels to go`),
  use: 'Use',
  show: 'Show my level',
  showOn: 'On “All” and when you finish',
  showOff: 'Hidden',
};
