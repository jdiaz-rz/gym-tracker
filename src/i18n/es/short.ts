// Textos de «Tengo menos»: acortar el entreno de hoy, en español.
export const short = {
  about: (min: number) => `Unos ${min} min`,
  left: (min: number) => `Faltan unos ${min} min`,
  open: 'Tengo menos',
  full: 'Día completo',
  shortened: 'Hoy va corto',
  title: '¿Cuánto tiempo tienes?',
  note: 'Solo por hoy. Pesos y descansos quedan igual.',
  time: 'Tiempo',
  minutes: (n: number) => `${n} min`,
  result: (min: number, sets: string) => `Queda en unos ${min} min, ${sets}.`,
  tooShort: (min: number, sets: string) => `No cabe: lo más corto son unos ${min} min, ${sets}.`,
  fix: 'Toca uno para que no cambie.',
  fixed: 'Fijo',
  out: 'Hoy no',
  apply: 'Hacerlo así hoy',
};
