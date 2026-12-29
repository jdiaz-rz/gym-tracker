// Textos del nivel, en español.
const points = (n: number): string => (n === 1 ? '1 punto' : `${n.toLocaleString('es-CO')} puntos`);

/** Solo la primera letra: los títulos van con mayúscula. */
const low = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export const level = {
  title: 'Nivel',
  name: (n: number) => `Nivel ${n}`,
  /** Uno por cada insignia. */
  titles: ['Constante', 'Firme', 'Imparable', 'Veterano', 'Leyenda'],
  /** Los que cambian si en el perfil la persona se compara con mujeres. */
  titlesHer: ['Constante', 'Firme', 'Imparable', 'Veterana', 'Leyenda'],
  left: (n: number, next: number) => `Te ${n === 1 ? 'falta' : 'faltan'} ${points(n)} para el nivel ${next}`,
  nextReward: (n: number, what: string) => `En el nivel ${n}: ${low(what)}`,
  up: (n: number) => `Subiste al nivel ${n}`,
  won: (what: string) => `Ganaste: ${low(what)}`,
  total: (n: number) => `${points(n)} en total`,
  week: 'Esta semana',
  weekNone: 'Todavía sin puntos esta semana.',
  plus: (n: number) => `+${n}`,
  how: 'Cómo se suma',
  gains: {
    gym: 'Día de gimnasio',
    salida: 'Día con una salida',
    semana: 'Llegar a tu meta de la semana',
    logro: 'Conseguir un logro',
  },
  goalHint: (days: number) => `${days === 1 ? '1 día activo' : `${days} días activos`}, en cualquier deporte`,
  rules: (days: number) =>
    `Cuentan hasta ${days} días por semana, y hacer más series no da más. Descansar no quita puntos.`,
  tints: { azul: 'Azul', naranja: 'Naranja', violeta: 'Violeta', verde: 'Verde' },
  locked: (name: string, n: number) => `${name}, se gana en el nivel ${n}`,
  rewardsTitle: 'Lo que se gana',
  rewards: {
    body: (color: string) => `Degradado ${color.toLowerCase()} para la imagen`,
    back: (name: string, tone: string) => `Fondo de ${name.toLowerCase()} en ${tone.toLowerCase()}`,
    figure: (tone: string) => `Cuerpo en ${tone.toLowerCase()} para la imagen`,
    badge: (title: string) => `Insignia y título «${title}»`,
  },
  show: 'Mostrar mi nivel',
  showOn: 'Sale en «Todo» y al terminar',
  showOff: 'Oculto',
};
