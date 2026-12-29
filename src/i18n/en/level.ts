// Textos del nivel, en inglés.
import type { level as es } from '../es/level';

const points = (n: number): string => (n === 1 ? '1 point' : `${n.toLocaleString('en-US')} points`);

const low = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export const level: typeof es = {
  title: 'Level',
  name: (n) => `Level ${n}`,
  titles: ['Steady', 'Solid', 'Unstoppable', 'Veteran', 'Legend'],
  titlesHer: ['Steady', 'Solid', 'Unstoppable', 'Veteran', 'Legend'],
  left: (n, next) => `${points(n)} to level ${next}`,
  nextReward: (n, what) => `At level ${n}: ${low(what)}`,
  up: (n) => `You reached level ${n}`,
  won: (what) => `You earned: ${low(what)}`,
  total: (n) => `${points(n)} in total`,
  week: 'This week',
  weekNone: 'No points yet this week.',
  plus: (n) => `+${n}`,
  how: 'How it adds up',
  gains: {
    gym: 'Gym day',
    salida: 'Day with an outing',
    semana: 'Meeting your weekly goal',
    logro: 'Earning an achievement',
  },
  goalHint: (days) => `${days === 1 ? '1 active day' : `${days} active days`}, in any sport`,
  rules: (days) => `Up to ${days} days a week count, and more sets don’t give more. Resting never takes points away.`,
  tints: { azul: 'Blue', naranja: 'Orange', violeta: 'Violet', verde: 'Green' },
  locked: (name, n) => `${name}, earned at level ${n}`,
  rewardsTitle: 'What you earn',
  rewards: {
    body: (color) => `${color} gradient for the image`,
    back: (name, tone) => `${name} background in ${tone.toLowerCase()}`,
    figure: (tone) => `${tone} body for the image`,
    badge: (title) => `Badge and title “${title}”`,
  },
  show: 'Show my level',
  showOn: 'On “All” and when you finish',
  showOff: 'Hidden',
};
