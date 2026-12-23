// Texts for the other sports: menu, manual logging, history and calendar.
import type { Dict } from '../es';

export const sports: Dict['sports'] = {
  names: { gym: 'Gym', running: 'Running', ciclismo: 'Cycling' },
  menu: {
    change: (name) => `Sport: ${name}. Change sport`,
    title: 'Change sport',
    close: 'Close',
  },
  tabs: { log: 'Log', history: 'History' },
  outings: (n) => (n === 1 ? '1 outing' : `${n} outings`),
  log: {
    byHand: 'Log an outing',
    week: 'This week',
    last: 'Latest outings',
    none: "You don't have any outings yet. Log the first one with its distance and time.",
  },
  form: {
    newTitle: 'Log outing',
    editTitle: 'Edit outing',
    missing: 'This outing no longer exists.',
    day: 'Which day?',
    yesterday: 'Yesterday',
    distance: 'Distance (km)',
    time: 'Time',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    climb: 'Meters climbed (optional)',
    pace: 'Pace',
    speed: 'Speed',
    problems: {
      distancia: 'Enter the distance in kilometers, for example 5.2.',
      tiempo: 'Enter how long it took.',
      subida: 'Meters climbed go without decimals.',
    },
    save: 'Save outing',
    remove: 'Delete outing',
    removeAsk: "This outing is deleted and can't be recovered.",
    removeYes: 'Yes, delete',
  },
  history: {
    calendar: 'Calendar',
    see: (date) => `See outings on ${date}`,
    noneMonth: 'No outings this month.',
    wholeMonth: 'See the whole month',
    climb: (m) => `${m} m climbed`,
  },
};
