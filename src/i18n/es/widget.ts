// Widget de Hoy en la pantalla de inicio de Android.
export const widget = {
  today: 'Hoy',
  rest: 'Descanso',
  skipped: (name: string) => `Saltaste ${name}`,
  /** «Primero, 4 × 4–6». */
  first: (plan: string) => `Primero, ${plan}`,
  count: (done: number, total: number) => `${done} de ${total} series`,
  finished: 'Listo por hoy',
  records: (n: number): string => (n === 1 ? 'récord' : 'récords'),
  /** Lo que dice el botón a quien no lo ve. */
  open: (exercise: string) => `Abrir ${exercise}`,
  /** «Mañana: Piernas». */
  then: (when: string, name: string) => `${when}: ${name}`,
  nothingNext: 'Nada en los próximos días',
};
