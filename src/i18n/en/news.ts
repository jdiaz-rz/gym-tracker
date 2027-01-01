// «Qué hay de nuevo», en inglés.
import type { news as es } from '../es/news';

export const news: typeof es = {
  title: 'What’s new',
  row: 'What changed in each version',
  version: (version) => `Version ${version}`,
  close: 'Got it',
  changes: {
    '1.0.0': [
      {
        title: 'The first version',
        text: 'Gym, Running, Walking and Cycling, with no account and no internet.',
      },
    ],
    '1.0.1': [
      {
        title: 'Report a problem',
        text: 'Writes the message with your phone’s details and you choose who gets it.',
      },
      {
        title: 'The app tells you when something fails',
        text: 'Before, it could close or say nothing. Now it lets you try again.',
      },
      {
        title: 'This list',
        text: 'It shows once with each version. After that it stays in Settings, Help.',
      },
    ],
  },
};
