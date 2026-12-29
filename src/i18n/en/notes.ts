// Textos de las notas del entreno, en inglés.
import type { notes as es } from '../es/notes';

export const notes: typeof es = {
  add: 'Add note',
  today: 'Today’s note',
  day: 'Note for the day',
  ofDate: 'Note',
  edit: 'Edit note',
  save: 'Save note',
  remove: 'Delete note',
  example: 'For example: try the close grip',
  next: 'You’ll see it next time, before your first set. If something hurts, use “Something bothers me”.',
  dayExample: 'For example: little sleep, it felt harder than usual',
  dayNext: 'It stays in this day’s history.',
  from: (date) => `Your note from ${date}`,
  takeOut: 'Remove this note',
  removed: 'Note removed',
  removedNote: 'It won’t show next time. It stays in the history.',
};
