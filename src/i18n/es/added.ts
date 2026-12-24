// Textos de dominadas y fondos con el propio peso: medir solo el lastre o contando el cuerpo.
export const added = {
  measure: 'Medir con',
  scopes: { total: 'Con tu cuerpo', lastre: 'Solo lastre' },
  withBody: (w: string) => `${w} con tu cuerpo`,
  onlyAdded: (w: string) => `${w} de lastre`,
  totalNote: 'Suma el peso corporal que tenías anotado cada día y el lastre.',
  yourBody: (w: string) => `${w} tu cuerpo`,
  withAdded: (w: string) => `Con ${w} de lastre`,
  none: 'Sin lastre',
  added: 'Lastre',
  addedNote: 'Muestra solo el lastre. La fuerza estimada sí cuenta tu cuerpo y después lo resta.',
  needsWeight: 'Anota tu peso corporal para ver tu fuerza estimada: con el lastre solo, el cálculo sale mal.',
  addWeight: 'Anotar mi peso',
  record: 'Más lastre o más repeticiones',
  goal: ' Es el lastre, sin contar tu cuerpo.',
};
