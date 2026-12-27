// Widget de Hoy en la pantalla de inicio de Android.
export const widget = {
  today: 'Hoy',
  rest: 'Descanso',
  skipped: (name: string) => `Saltaste ${name}`,
  first: (exercise: string) => `Primero: ${exercise}`,
  next: (exercise: string) => `Sigue: ${exercise}`,
  count: (done: number, total: number) => `${done} de ${total} series`,
  finished: 'Terminado.',
  /** «Mañana: Piernas». */
  then: (when: string, name: string) => `${when}: ${name}`,
  nothingNext: 'Nada en los próximos días',
};
