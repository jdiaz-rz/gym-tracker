// Textos de la racha de semanas y los logros, en español.
const weeks = (n: number): string => (n === 1 ? '1 semana' : `${n} semanas`);

export const streak = {
  title: 'Racha',
  now: (n: number): string => (n === 1 ? 'semana seguida' : 'semanas seguidas'),
  thisWeek: (days: number, goal: number) => `Esta semana: ${days} de ${goal} días`,
  met: (days: number): string => `Esta semana ya llegaste a tu meta: ${days} ${days === 1 ? 'día' : 'días'}`,
  pausedNow: 'Esta semana está en pausa',
  best: (n: number) => `Tu mejor racha: ${weeks(n)}`,
  bestNow: 'Es tu mejor racha',
  neutral: 'Las grises son de descarga o de pausa: no suman ni la rompen.',
  none: 'Empieza a contar con tu primera serie.',
  strip: (met: number, of: number) => `Llegaste a tu meta en ${met} de las últimas ${weeks(of)}`,
  goal: 'Cambiar meta',
  goalTitle: 'Días por semana',
  goalNote: 'Vale desde esta semana. Las de antes quedan como estaban.',
  goalOf: (n: number): string => (n === 1 ? '1 día' : `${n} días`),
  suggested: (n: number) => `Según tu rutina, ${n}: un día menos, para que faltar una vez no la rompa.`,
  pause: 'Pausar semana',
  pauseTitle: 'Semanas en pausa',
  pauseNote: 'Para vacaciones o cuando no puedas ir. No suma, pero no rompe la racha.',
  week: (from: string, to: string) => `Del ${from} al ${to}`,
  which: { antes: 'Semana pasada', esta: 'Esta semana', luego: 'La que viene' },
  daysOf: (days: number, goal: number) => `${days} de ${goal} días`,
};

const big = (n: number) => n.toLocaleString('es-CO');
export const achievements = {
  title: 'Logros',
  detail: (n: number): string => (n === 0 ? 'Todavía ninguno' : n === 1 ? '1 conseguido' : `${n} conseguidos`),
  earned: 'Conseguidos',
  next: 'Te faltan',
  none: 'Aquí van quedando con su fecha. El primero llega a los 10 entrenos.',
  names: {
    entrenos: (n: number) => `${big(n)} entrenos`,
    semanas: (n: number) => `${big(n)} semanas seguidas`,
    records: (n: number) => `${big(n)} récords`,
    kilos: (n: number) => `${big(n)} kg movidos`,
    running: (n: number) => `${big(n)} km corriendo`,
    ciclismo: (n: number) => `${big(n)} km en bici`,
    caminata: (n: number) => `${big(n)} km caminando`,
  },
  now: (n: number) => `Llevas ${big(n)}`,
  bestSoFar: (n: number) => `Lo más que has llegado es ${big(n)}`,
  fresh: 'Logro nuevo',
  withThis: 'Con esta salida llegaste a',
};
