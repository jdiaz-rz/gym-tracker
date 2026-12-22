// Textos de las máquinas asistidas: ahí el peso es ayuda, así que mejorar es usar menos.
export const assisted = {
  loadHint: 'Carga = ayuda de la máquina: con menos peso haces más fuerza tú',
  suggest: {
    less: (w: string) => `Baja la ayuda a ${w}`,
    more: (w: string) => `Sube la ayuda a ${w}`,
    keepNone: 'Ya lo haces sin ayuda: prueba la variante de peso corporal.',
    keepOnce: (reps: number) =>
      `La vez anterior alguna serie quedó por debajo de ${reps}. Si se repite, te sugeriré más ayuda.`,
    keepIncomplete: (sets: number, reps: number) => `Para bajar la ayuda, haz las ${sets} series llegando a ${reps}.`,
    keepWhen: (reps: number) => `Cuando llegues a ${reps} en todas las series, toca bajar la ayuda.`,
    deloadLighter: 'Semana de descarga: un poco más de ayuda, menos series y sin llegar al fallo.',
    discomfort: 'Por tu molestia, más ayuda que la última vez.',
    discomfortKeep: 'Por tu molestia, no bajes la ayuda todavía.',
  },
  advice: {
    mantener: 'Molestia leve: puedes hacerlo, pero sin bajar la ayuda. Si aumenta mientras lo haces, para.',
    bajar: 'Ponle más ayuda o cámbialo por hoy. Si mañana te molesta más que antes, ponle más.',
  },
  record: (now: string, before: string) => `Menos ayuda o más repeticiones: ${now} (antes ${before})`,
  help: (w: string) => `${w} de ayuda`,
  least: 'Menor ayuda',
  leastOn: (date: string) => `Con menos ayuda · ${date}`,
  chart: 'Ayuda usada',
  chartNote: 'La menor ayuda que usaste cada día. Si la línea baja, vas mejorando.',
  chartValue: (w: string) => `Ayuda ${w}`,
  goal: {
    target: (unit: string) => `Ayuda a la que quieres llegar (${unit})`,
    lessThan: (w: string) => `Menos de ${w}`,
    howReached: 'Se cumple cuando anotes una serie con esa ayuda o menos. Pon 0 para hacerlo sin ayuda.',
    least: (w: string) => ` Lo menos que has usado aquí: ${w}.`,
    alreadyDone: 'Ya usaste esa ayuda o menos: la meta quedará cumplida.',
    needsSet: 'Anota primero una serie con esta máquina, para saber desde qué ayuda empiezas.',
  },
};
