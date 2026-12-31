// Textos de «Contar un problema», en inglés.
import type { problem as es } from '../es/problem';

export const problem: typeof es = {
  title: 'Report a problem',
  row: 'Writes a message to send to whoever gave you the app',
  intro:
    'Say what you did and what happened. Fortka writes the message and you choose who gets it, for example on WhatsApp.',
  field: 'What happened?',
  placeholder: 'For example: I saved a set and it didn’t show up.',
  preview: 'This is everything that gets sent',
  privacy: 'It doesn’t include your workouts, your weight or your location. You can change it before sending.',
  send: 'Choose who to send it to',
  copied: 'Copied. Paste it wherever you want to send it.',
  notSent: 'That couldn’t be opened. Press and hold the message to copy it.',
  message: {
    title: 'Problem in Fortka',
    version: (version, built) => `Version: ${version}${built ? `, built on ${built}` : ''}`,
    model: (model) => `Phone: ${model}`,
    system: (system) => `System: ${system}`,
    language: (language) => `Language: ${language}`,
    error: (at, where) => `Last error: ${at}${where ? `, in ${where}` : ''}`,
  },
};
