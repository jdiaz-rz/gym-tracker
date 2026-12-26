// Textos de las calorías aproximadas, en español.
export const calories = {
  gym: (n: string) => `Aprox. ${n} kcal por entrenar`,
  guessed: 'Según tus series: las anotaste casi juntas.',
  day: (n: string) => `Con lo que saliste, unas ${n} en el día.`,
  /** El rótulo encima del número, en una salida. */
  about: 'Aprox.',
  amount: (n: string) => `${n} kcal`,
  noWeight: 'Anota tu peso para ver las calorías',
  settings: {
    group: 'Calorías',
    title: 'Calorías aproximadas',
    on: 'Lo que gastas de más por moverte, según tu peso. Un reloj puede marcar más.',
    off: 'No se muestran.',
  },
};
