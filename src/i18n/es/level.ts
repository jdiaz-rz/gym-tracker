// Textos del nivel, en español.
const points = (n: number): string => (n === 1 ? '1 punto' : `${n.toLocaleString('es-CO')} puntos`);

export const level = {
  title: 'Nivel',
  name: (n: number) => `Nivel ${n}`,
  left: (n: number, next: number) => `Te ${n === 1 ? 'falta' : 'faltan'} ${points(n)} para el nivel ${next}`,
  nextReward: (n: number, what: string) => `En el nivel ${n}: ${what.toLowerCase()}`,
  up: (n: number) => `Subiste al nivel ${n}`,
  won: (what: string) => `Ganaste: ${what.toLowerCase()}`,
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
  tint: 'Color de los músculos',
  tintNote: 'Se ve en el cuerpo de toda la app. Los rangos conservan sus colores.',
  tints: { rojo: 'Rojo', azul: 'Azul', naranja: 'Naranja', violeta: 'Violeta', verde: 'Verde' },
  locked: (name: string, n: number) => `${name}, se gana en el nivel ${n}`,
  rewardsTitle: 'Lo que se gana',
  rewards: {
    body: (color: string) => `Músculos en ${color.toLowerCase()}`,
    back: (name: string) => `Fondo ${name.toLowerCase()} para la imagen`,
    badge: 'Insignia nueva',
  },
  show: 'Mostrar mi nivel',
  showOn: 'Sale en «Todo» y al terminar',
  showOff: 'Oculto',
};
