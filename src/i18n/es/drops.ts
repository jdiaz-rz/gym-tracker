// Series descendentes.
export const drops = {
  start: (set: number) => `Bajar peso en la serie ${set}`,
  short: 'Bajar el peso',
  finish: 'Terminar aquí',
  name: (n: number) => `Bajada ${n}`,
  of: (n: number, set: number) => `Serie ${set}, bajada ${n}`,
  fix: (n: number) => `Corregir bajada ${n}`,
  noRest: 'Quita peso y sigue sin descansar.',
  set: 'Serie',
  to: 'Bajando a',
  save: (n: number) => `Guardar bajada ${n}`,
  remove: 'Borrar bajada',
  /** Debajo de las series en el historial. */
  then: (text: string) => `Bajando: ${text}`,
  toggle: 'Terminar bajando el peso',
  toggleNote: 'En la última serie, la app te ofrece seguir con menos peso y sin descansar.',
  line: 'la última descendente',
  lastIs: 'Es la última: al terminarla, baja el peso y sigue.',
  onToday: (name: string) => `${name}: hoy la última es descendente`,
  offToday: (name: string) => `${name}: hoy sin descendente`,
};
