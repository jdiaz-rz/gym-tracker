// «Qué hay de nuevo», en inglés.
import type { news as es } from '../es/news';

export const news: typeof es = {
  title: 'What’s new',
  row: 'What changed in each version',
  version: (version) => `Version ${version}`,
  close: 'Got it',
  changes: {
    '1.0.1': [
      {
        title: 'Report a problem',
        text: 'If something goes wrong, Settings, Help writes a message with your phone’s details. You read it and choose who gets it.',
      },
      {
        title: 'The app tells you when something fails',
        text: 'Before, it could close or say nothing. Now it tells you what happened and lets you try again.',
      },
      {
        title: 'This list',
        text: 'It shows once with each new version and stays in Settings, Help.',
      },
    ],
  },
};
