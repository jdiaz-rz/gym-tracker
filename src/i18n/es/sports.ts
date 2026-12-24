// Textos de los otros deportes: menú, registro a mano, historial y calendario.
import type { SportId } from '@/domain/sports';

const outings = (n: number) => (n === 1 ? '1 salida' : `${n} salidas`);

export const sports = {
  names: { gym: 'Gimnasio', running: 'Running', ciclismo: 'Ciclismo' } as Record<SportId, string>,
  menu: {
    change: (name: string) => `Deporte: ${name}. Cambiar de deporte`,
    title: 'Tus deportes',
    note: 'Cada deporte tiene sus propias pestañas y su progreso. Tu perfil, tus molestias y la copia de seguridad valen para todos.',
    close: 'Cerrar',
    thisWeek: (total: string) => `${total} esta semana`,
  },
  tabs: { log: 'Registrar', history: 'Historial' },
  outings,
  log: {
    byHand: 'Anotar a mano',
    week: 'Esta semana',
    last: 'Últimas salidas',
    none: 'Aún no tienes salidas. Graba la primera o anótala a mano.',
  },
  form: {
    newTitle: 'Anotar salida',
    editTitle: 'Corregir salida',
    missing: 'Esta salida ya no existe.',
    day: '¿Qué día?',
    yesterday: 'Ayer',
    distance: 'Distancia (km)',
    time: 'Tiempo',
    hours: 'Horas',
    minutes: 'Minutos',
    seconds: 'Segundos',
    climb: 'Metros de subida',
    optional: 'Opcional',
    pace: 'Ritmo',
    speed: 'Velocidad',
    problems: {
      distancia: 'Escribe la distancia en kilómetros, por ejemplo 5,2.',
      tiempo: 'Escribe cuánto duró.',
      subida: 'Los metros de subida van sin decimales.',
    },
    save: 'Guardar salida',
    saveEdit: 'Guardar cambios',
    remove: 'Borrar esta salida',
    removeAsk: 'Se borra esta salida y no se puede recuperar.',
    removeYes: 'Sí, borrar',
  },
  progress: {
    none: 'Cuando tengas salidas, aquí verás tu distancia por semana y tus mejores marcas.',
    weeklyDistance: 'Distancia por semana',
    weeklyTime: 'Tiempo por semana',
    weekOf: (date: string) => `Semana del ${date}`,
    marks: 'Mejores marcas',
    farthest: 'Más distancia',
    longest: 'Más tiempo',
    highest: 'Más subida',
    bestPace: (km: number) => `Mejor ritmo en ${km} km o más`,
    bestSpeed: (km: number) => `Mejor velocidad en ${km} km o más`,
    averageNote: 'El ritmo y la velocidad son el promedio de toda la salida.',
  },
  history: {
    calendar: 'Calendario',
    see: (date: string) => `Ver las salidas del ${date}`,
    noneMonth: 'No hay salidas este mes.',
    wholeMonth: 'Ver todo el mes',
    withOuting: 'Con salida',
  },
};
