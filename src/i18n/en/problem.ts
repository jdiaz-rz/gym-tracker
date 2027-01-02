// Textos de «Contar un problema», en inglés.
import type { problem as es } from '../es/problem';

export const problem: typeof es = {
  title: 'Report a problem',
  tell: 'Report the problem',
  row: 'Writes the message and you decide whether to send it',
  kinds: { cerro: 'It closed', guardar: 'Didn’t save', ver: 'Looks wrong', otra: 'Something else' },
  ask: {
    cerro: 'What were you doing when it closed?',
    guardar: 'What did you save that didn’t stay?',
    ver: 'Which screen, and what looks wrong?',
    otra: 'Say what you did and what happened.',
  },
  preview: 'This is everything that gets sent',
  privacy: 'It doesn’t include your workouts, your weight or your location.',
  mailPrivacy:
    'If you write to Fortka, your email address arrives too. It’s only used to answer you and fix the problem.',
  mail: 'Write to Fortka',
  noMail: (email) => `No email app opened. Write to ${email}, or press and hold the message to copy it.`,
  send: 'Send it to someone else',
  copied: 'Copied. Paste it wherever you want to send it.',
  notSent: 'That couldn’t be opened. Press and hold the message to copy it.',
  message: {
    title: 'Problem in Fortka',
    version: (version) => `Version ${version}`,
    error: (at, where) => `Last error: ${at}${where ? `, in ${where}` : ''}`,
  },
};
