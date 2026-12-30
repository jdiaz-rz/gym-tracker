// Textos del nivel, en español.
const points = (n: number): string => (n === 1 ? '1 punto' : `${n.toLocaleString('es-CO')} puntos`);

export const level = {
  title: 'Nivel',
  onImage: 'Tu nivel',
  onImageHint: 'Tu insignia, arriba a la izquierda',
  name: (n: number) => `Nivel ${n}`,
  /** Uno por cada insignia. */
  titles: ['Constante', 'Firme', 'Imparable', 'Veterano', 'Leyenda'],
  /** Los que cambian si en el perfil la persona se compara con mujeres. */
  titlesHer: ['Constante', 'Firme', 'Imparable', 'Veterana', 'Leyenda'],
  left: (n: number, next: number) => `Te ${n === 1 ? 'falta' : 'faltan'} ${points(n)} para el nivel\u00a0${next}`,
  points: (n: number) => `Te ${n === 1 ? 'falta' : 'faltan'} ${points(n)}`,
  to: (next: number) => `para el nivel\u00a0${next}`,
  edge: (title: string, n: number) => `El borde se enciende con cada nivel. En el ${n} cambia y eres ${title}.`,
  nextWin: 'Lo próximo que ganas',
  forImages: 'Para tus imágenes',
  forBadge: 'Tu insignia cambia',
  up: (n: number) => `Subiste al nivel\u00a0${n}`,
  won: {
    body: (color: string) => `Ganaste los músculos en ${color.toLowerCase()} para tus imágenes`,
    back: (name: string, tone: string) =>
      `Ganaste el fondo de ${name.toLowerCase()} en ${tone.toLowerCase()} para tus imágenes`,
    figure: (tone: string) => `Ganaste el cuerpo en ${tone.toLowerCase()} para tus imágenes`,
    badge: (title: string) => `Ahora eres ${title}`,
  },
  now: 'Ahora eres',
  /** «5 meses y 3 semanas entrenando» */
  trained: (months: number, weeks: number): string => {
    const m = months === 1 ? '1 mes' : `${months} meses`;
    const w = weeks === 1 ? '1 semana' : `${weeks} semanas`;
    return `${months && weeks ? `${m} y ${w}` : months ? m : w} entrenando`;
  },
  training: (trained: string) => `Llevas ${trained}.`,
  imageBack: 'Escudo',
  changed: 'Tu insignia cambió.',
  go: 'Seguir',
  week: 'Esta semana',
  plus: (n: number) => `+${n}`,
  how: 'Cómo se suma',
  gains: {
    gym: 'Día de gimnasio',
    salida: 'Día con una salida',
    semana: 'Llegar a tu meta',
    logro: 'Conseguir un logro',
  },
  each: (n: number, weekly: boolean) => `${n} puntos ${weekly ? 'cada semana' : 'cada uno'}`,
  days: (n: number): string => (n === 1 ? '1 día' : `${n} días`),
  missing: (n: number): string => (n === 1 ? 'falta 1 día' : `faltan ${n} días`),
  none: 'ninguno',
  met: 'cumplida',
  achieved: (n: number): string => (n === 1 ? '1 logro' : `${n} logros`),
  rules: (days: number) =>
    `Cuentan hasta ${days} días por semana, de cualquier deporte. Hacer más series no da más, y descansar no quita puntos.`,
  tints: { azul: 'Azul', naranja: 'Naranja', violeta: 'Violeta', verde: 'Verde' },
  locked: (name: string, n: number) => `${name}, se gana en el nivel ${n}`,
  rewardsTitle: 'Lo que se gana',
  rewards: {
    body: (color: string) => `Músculos en ${color.toLowerCase()}`,
    back: (name: string, tone: string) => `Fondo de ${name.toLowerCase()} en ${tone.toLowerCase()}`,
    figure: (tone: string) => `Cuerpo en ${tone.toLowerCase()}`,
    badge: (title: string) => `Insignia y título «${title}»`,
  },
  start: 'Al empezar',
  range: (from: number, to: number) => `Niveles ${from} a ${to}`,
  since: (n: number) => `Desde el nivel\u00a0${n}`,
  yours: 'Ya es tuyo',
  levelsLeft: (n: number): string => (n === 1 ? 'Te falta 1 nivel' : `Te faltan ${n} niveles`),
  use: 'Usar',
  show: 'Mostrar mi nivel',
  showOn: 'Sale en «Todo» y al terminar',
  showOff: 'Oculto',
};
