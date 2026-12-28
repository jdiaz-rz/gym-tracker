// Textos de «Está ocupada»: con qué reemplazar un ejercicio mientras se desocupa, en español.
export const busy = {
  open: 'Está ocupada',
  title: 'Mientras se desocupa',
  note: 'Trabajan lo mismo. Solo por hoy.',
  none: 'No hay otro ejercicio de este músculo para proponerte.',
  loading: 'Buscando…',
  each: (variant: string) => `${variant}, en cada mano`,
  last: 'la última vez',
  approx: 'aproximado',
  /** Peso de una máquina asistida. */
  help: 'de ayuda',
  first: 'Primera vez: empieza suave',
  search: 'Buscar otro',
  later: 'Hacerlo después',
  laterNote: (name: string) => `Sigue con ${name} y vuelve luego`,
  moved: (name: string) => `${name} quedó para después, solo hoy.`,
  /** Con series ya anotadas solo se puede dejar para después. */
  laterOnly: 'Solo por hoy.',
};
