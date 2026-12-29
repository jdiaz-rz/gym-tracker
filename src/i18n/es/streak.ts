// Textos de la racha de semanas y los logros, en español.
const weeks = (n: number): string => (n === 1 ? '1 semana' : `${n} semanas`);

export const streak = {
  title: 'Racha',
  now: (n: number): string => (n === 1 ? 'semana seguida' : 'semanas seguidas'),
  met: 'Esta semana ya cuenta',
  pausedNow: 'Esta semana está en pausa',
  best: (n: number) => `Tu mejor racha: ${weeks(n)}.`,
  bestNow: 'Es tu mejor racha.',
  neutral: (n: number): string =>
    n === 1
      ? 'La gris fue de descarga o de pausa: no suma ni rompe la racha.'
      : 'Las grises fueron de descarga o de pausa: no suman ni rompen la racha.',
  none: 'Empieza a contar con tu primera serie.',
  strip: (met: number, of: number) => `Llegaste a tu meta en ${met} de las últimas ${weeks(of)}`,
  goal: 'Cambiar meta',
  missing: (n: number) => `Te ${n === 1 ? 'falta 1 día' : `faltan ${n} días`} para que esta semana cuente`,
  soFar: (days: number, goal: number) => `Llevas ${days} de ${goal}.`,
  goalTitle: '¿Cuántos días por semana?',
  goalNote: 'Vale desde esta semana. Las de antes quedan como estaban.',
  goalOf: (n: number): string => (n === 1 ? '1 día' : `${n} días`),
  suggested: 'Es lo que va con tu rutina: un día menos, para que faltar una vez no rompa la racha.',
  better: (n: number) => `Con tu rutina van ${n}: un día menos, para que faltar una vez no rompa la racha.`,
  saveGoal: 'Guardar meta',
  pause: 'Pausar semana',
  pauseTitle: '¿Qué semana pausas?',
  pauseNote: 'Para vacaciones o cuando no puedas ir. No suma, pero no rompe la racha.',
  week: (from: string, to: string) => `Del ${from} al ${to}`,
  which: { antes: 'La semana pasada', esta: 'Esta semana', luego: 'La que viene' },
  daysOf: (days: number, goal: number) => `${days} de ${goal} días`,
};

const big = (n: number) => n.toLocaleString('es-CO');
export const achievements = {
  title: 'Logros',
  page: 'Racha y logros',
  count: (n: number): string => (n === 1 ? '1 logro conseguido' : `${n} logros conseguidos`),
  nearest: 'El que tienes más cerca',
  left: {
    entrenos: (n: number) => (n === 1 ? 'Te falta 1 entreno' : `Te faltan ${big(n)} entrenos`),
    semanas: (n: number) => (n === 1 ? 'Te falta 1 semana' : `Te faltan ${big(n)} semanas`),
    records: (n: number) => (n === 1 ? 'Te falta 1 récord' : `Te faltan ${big(n)} récords`),
    kilos: (n: number) => `Te faltan ${big(n)} kg`,
    km: (n: number) => `Te ${n === 1 ? 'falta' : 'faltan'} ${big(n)} km`,
  },
  kinds: {
    entrenos: 'Entrenos',
    semanas: 'Semanas seguidas',
    records: 'Récords',
    kilos: 'Kilos movidos',
    running: 'Kilómetros corriendo',
    ciclismo: 'Kilómetros en bici',
    caminata: 'Kilómetros caminando',
  },
  /** El número de una meta, corto. */
  step: (n: number): string =>
    n >= 1_000_000
      ? `${n / 1_000_000} ${n === 1_000_000 ? 'millón' : 'millones'}`
      : n >= 10_000
        ? `${n / 1000} mil`
        : big(n),
  yourBest: (n: number) => `Tu mejor: ${big(n)}`,
  detail: (n: number): string => (n === 0 ? 'Todavía ninguno' : n === 1 ? '1 conseguido' : `${n} conseguidos`),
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
  fresh: 'Logro nuevo',
  withThis: 'Con esta salida llegaste a',
};
