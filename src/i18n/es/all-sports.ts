// Pantalla «Todo»: todos los deportes juntos.
export const allSports = {
  name: 'Todo',
  menuDetail: (days: number) => `${days === 1 ? '1 día activo' : `${days} días activos`} esta semana`,
  week: 'Esta semana',
  rest: 'Descanso',
  workout: 'Entreno',
  month: 'Tu mes',
  activeDays: (n: number) => (n === 1 ? '1 día activo' : `${n} días activos`),
  see: (date: string, sports: string) => `Ver el ${date}: ${sports}`,
  dayNote: 'Toca un día para ver qué hiciste.',
  rows: { days: 'Días activos', minutes: 'Tiempo', kcal: 'Calorías aprox.', kg: 'Kilos movidos', meters: 'Distancia' },
  nothing: 'Ese mes no tiene nada anotado.',
  nothingYet: 'Este mes todavía no tiene nada anotado.',
  noneBefore: (name: string) => `En ${name.toLowerCase()} no hubo nada para comparar.`,
  bySport: 'Por deporte',
  workouts: (n: number) => (n === 1 ? '1 entreno' : `${n} entrenos`),
  open: (name: string) => `Ir a ${name}`,
};
