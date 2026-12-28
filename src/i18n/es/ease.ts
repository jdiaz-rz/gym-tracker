// Textos de cuánto cuesta el peso en cada máquina y de copiar una variante, en español.
const weeks = (n: number) => (n === 1 ? '1 semana tuya' : `${n} semanas tuyas`);

export const ease = {
  title: 'Cuánto cuesta aquí',
  equal: (here: string, there: string, name: string) => `${here} aquí son como ${there} en ${name}`,
  /** Dominadas y fondos: lo que se mueve en total. */
  equalBody: (here: string, there: string, name: string) =>
    `${here} aquí son como mover ${there} en ${name}, contando tu cuerpo`,
  equalThere: (there: string, here: string, name: string) => `${there} en ${name} son como ${here} aquí`,
  each: (load: string) => `${load} en cada mano`,
  here: 'Aquí',
  on: (name: string) => `En ${name}`,
  /** Van después del nombre del otro ejercicio, en el cuadro que compara los dos. */
  eachHand: ', en cada mano',
  withBody: ', contando tu cuerpo',
  measured: (n: number) => `Medido con ${weeks(n)}. Se ajusta solo cada semana que hagas los dos.`,
  similar: (n: number) =>
    `Aproximado, con ${weeks(n)}: es otro movimiento del mismo músculo. Mejora cada semana que hagas los dos.`,
  sibling: (n: number) => `Comparada con la otra, con ${weeks(n)}. Se ajusta sola cada semana que uses las dos.`,
  unknown: (name: string, canTell: boolean) =>
    `Para medirla, usa también ${name} en las mismas 4 semanas${canTell ? ', o dilo tú' : ''}.`,
  tell: 'Decirlo yo',
  fixHere: (there: string, name: string) => `¿Cuánto pondrías aquí para que cueste lo mismo que ${there} en ${name}?`,
  manual: 'Lo pusiste tú.',
  typical: (name: string) =>
    `Es lo normal en este tipo de máquina, no la tuya. Para medirla, haz también peso libre, como ${name}, en las mismas 4 semanas.`,
  toMeasure: (name: string, twin: boolean) =>
    `Para medirla, haz también peso libre, como ${name}${twin ? ', o usa la otra máquina' : ''}, en las mismas 4 semanas.`,
  orTwin: 'También sirve usar la otra máquina.',
  alone: 'Si usas otra máquina para este ejercicio, agrégala como variante y se comparan solas.',
  ranks: 'Cuenta para tu rango como el peso libre.',
  fix: 'Corregir',
  auto: 'Medir sola',
  fixQuestion: (here: string, name: string) => `¿A cuánto se parecen ${here} de aquí en ${name}?`,
  fixBody: 'Cuenta también lo que pesas.',
  start: (from: string, set: string, here: string) =>
    `Con lo que hiciste en ${from} (${set}), aquí serían unos ${here}.`,
  rough: 'Es aproximado: si se siente pesado, baja.',
  first: 'Primera vez en esta máquina: empieza suave.',
  firstMore: 'Cuando uses las dos en las mismas 4 semanas, se comparan solas.',
  brand: 'Marca',
  brandExample: 'Ej. Technogym',
  optional: '(opcional)',
  brandOptional: 'Marca (opcional)',
  copyFrom: 'Copiar de',
  copyNone: 'Ninguna',
  copyNote: 'Trae el equipo, la unidad, el aumento y el dibujo en 3D. La foto y los ajustes empiezan vacíos.',
};
