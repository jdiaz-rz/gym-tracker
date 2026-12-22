// Textos de dominadas y fondos con el propio peso: medir solo el lastre o contando el cuerpo.
export const added = {
  measure: 'Medir con',
  scopes: { total: 'Con tu cuerpo', lastre: 'Solo lastre' },
  withBody: (w: string) => `${w} con tu cuerpo`,
  onlyAdded: (w: string) => `${w} de lastre`,
  totalNote: 'Suma el peso corporal que tenías anotado cada día y el lastre.',
  addedNote: 'Muestra solo el lastre. La fuerza estimada sí cuenta tu cuerpo y después lo resta.',
  needsWeight: 'Anota tu peso corporal para ver tu fuerza estimada: con el lastre solo, el cálculo sale mal.',
  addWeight: 'Anotar mi peso',
  record: (now: string, before: string) => `Más lastre o más repeticiones: ${now} (antes ${before})`,
  goal: ' Es el lastre, sin contar tu cuerpo.',
};
