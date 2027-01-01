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
        title: 'Account and cloud copy',
        text: 'If you change phones, sign in and your data comes back. You don’t need it to train.',
      },
      {
        title: 'Backup has its own screen',
        text: 'Turn on the automatic one, set a password or import another.',
      },
      {
        title: 'Report a problem',
        text: 'Writes the message with your phone’s details and you choose who gets it.',
      },
      {
        title: 'The app tells you when something fails',
        text: 'Before, it could close or say nothing. Now it lets you try again.',
      },
    ],
  },
};
