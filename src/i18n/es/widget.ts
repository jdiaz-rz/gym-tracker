// Los widgets de la pantalla de inicio de Android y la página para escogerlos.
import type { OutingKind } from '@/domain/outing-plan';

/** Cómo hacer la que toca: según el tipo o, si es la normal de otro deporte, según cuál. */
type Note = OutingKind | 'caminata' | 'ciclismo';

export const widget = {
  today: 'Hoy',
  rest: 'Descanso',
  /** Mientras corre el descanso entre series. */
  resting: 'Descansa',
  /** Encima del reloj, en iPhone. */
  turnIn: 'Te toca en',
  restDay: 'Día de descanso',
  notToday: 'Hoy no toca',
  skipped: 'Lo saltaste hoy',
  /** «Saltado / por hoy», donde no cabe lo demás. */
  skippedShort: 'Saltado',
  forToday: 'por hoy',
  undo: 'Deshacer',
  moveWeek: 'Mover la semana',
  /** «Empieza aquí, 4 × 4–6». */
  first: (plan: string) => `Empieza aquí, ${plan}`,
  firstShort: 'Empieza aquí',
  count: (done: number, total: number) => `${done} de ${total} series`,
  finished: 'Listo por hoy',
  finishedShort: '¡Listo!',
  minutes: (n: number) => `${n} min`,
  /** Sigue a «26 series». */
  inMinutes: (n: number) => `en ${n} min`,
  records: (n: number) => (n === 1 ? '1 récord' : `${n} récords`),
  /** Gimnasio y salida el mismo día, las dos hechas. */
  allDone: 'Todo listo',
  gymAnd: (outing: string) => `Gimnasio y ${outing}`,
  doneOf: (done: number, total: number) => `${done} de ${total} hoy`,
  /** Lo que dice el botón a quien no lo ve. */
  open: (exercise: string) => `Abrir ${exercise}`,
  /** «Mañana: Piernas». */
  then: (when: string, name: string) => `${when}: ${name}`,
  nothingNext: 'Nada en los próximos días',
  /** En el tamaño grande: los ejercicios que no caben, lo que falta por hacer y lo que va del día. */
  more: (n: number) => `Y ${n} más`,
  toDo: 'por hacer',
  restToday: 'Hoy descansas',
  soFar: 'Llevas hoy',
  /** Más de una semana sin abrir la app: ya no se sabe qué toca. */
  stale: { title: 'Ábrela y mira qué te toca', text: 'Hace más de una semana que no entras.' },
  noRoutine: { title: 'Arma tu rutina', text: 'Y aquí ves lo que te toca cada día.' },
  outing: {
    /** Cuando el gimnasio ya está o hoy no toca. */
    gymDone: 'Gimnasio listo',
    gymRest: 'Hoy descansas del gimnasio',
    gymRestShort: 'Hoy sin gimnasio',
    missing: 'Te falta la salida',
    missingShort: 'Te falta',
    record: 'Grabar',
    notes: {
      suave: 'A un ritmo en el que puedas conversar',
      larga: 'La más larga de tu semana, sin prisa',
      rapida: 'Más rápido de lo normal',
      caminata: 'A paso cómodo',
      ciclismo: 'Sin apurarte, para sumar distancia',
    } as Record<Note, string>,
    /** Donde no cabe la otra. */
    shortNotes: {
      suave: 'A ritmo tranquilo',
      larga: 'Larga, sin prisa',
      rapida: 'Más rápido',
      caminata: 'A paso cómodo',
      ciclismo: 'Sin apurarte',
    } as Record<Note, string>,
    turn: (n: number, total: number) => `Salida ${n} de ${total} de la semana`,
    ofWeek: (done: number, total: number) => `${done} de ${total === 1 ? '1 salida' : `${total} salidas`} esta semana`,
    count: (done: number, total: number) => `${done} de ${total === 1 ? '1 salida' : `${total} salidas`}`,
    ofWeekShort: (done: number, total: number) => `${done} de ${total} esta semana`,
    done: 'Saliste hoy',
    thisWeek: 'Esta semana',
    /** «12,4 km en 3 salidas». */
    inOutings: (amount: string, n: number) => `${amount} en ${n === 1 ? '1 salida' : `${n} salidas`}`,
    /** En la barra, encima de «3 de 3». */
    week: 'Semana',
    upcoming: 'Próxima',
    /** Después de «Próxima:»: «sábado, 6 km». */
    next: (day: string, amount: string) => `${day}, ${amount}`,
    nextOuting: 'Próxima salida',
    notToday: 'Hoy no te toca salir',
    goOut: '¿Sales hoy?',
    makePlan: 'Armar un plan',
    recordOuting: 'Grabar salida',
    last: (amount: string) => `La última: ${amount}`,
    lastOn: (last: string, when: string) => `${last}, ${when}`,
    inTime: (time: string) => `en ${time}`,
    timeAt: (time: string, speed: string) => `${time}, a ${speed}`,
    /** Debajo del ritmo, y donde no cabe. */
    pace: { long: 'min por km', short: 'por km' },
    live: {
      /** Debajo de cada número. */
      time: 'tiempo',
      left: 'te faltan',
      /** En la pantalla bloqueada del iPhone. */
      pace: 'Ritmo por km',
      /** Ya llegó: «¡Listo! / lo de hoy». */
      reached: '¡Listo!',
      reachedOf: 'lo de hoy',
      /** En el widget del iPhone: «3 km / hechos», «5:38 / el último km» y «4 km / es lo de hoy». */
      done: 'hechos',
      last: (km: number) => (km === 1 ? 'el último km' : `los últimos ${km} km`),
      lastShort: (km: number) => (km === 1 ? 'el último' : `últimos ${km} km`),
      /** «19,6 / km/h, los últimos 5». */
      lastSpeed: (km: number) => `km/h, los últimos ${km}`,
      goal: 'es lo de hoy',
      moving: 'Tiempo en movimiento',
      /** «Te falta 1 km». */
      missing: (amount: string, one: boolean) => `Te ${one ? 'falta' : 'faltan'} ${amount}`,
      /** Después del tiempo, donde no cabe más. */
      recording: (time: string) => `${time}, grabando`,
      /** «Cada kilómetro», y debajo «5:24 / Km 1». `unit`: solo si no es minutos. */
      each: (km: number, unit: string) => (km === 1 ? 'Cada kilómetro' : `Cada ${km} km`) + (unit && `, en ${unit}`),
      km: (n: number) => `Km ${n}`,
      average: 'Promedio',
    },
  },
  week: {
    title: 'Esta semana',
    complete: 'Semana completa',
    completeShort: 'Completa',
    days: (n: number): string => (n === 1 ? 'día' : 'días'),
  },
  page: {
    title: 'Widget',
    intro: 'Elige uno y tu celular te pregunta dónde ponerlo. Después lo puedes estirar.',
    names: { hoy: 'Hoy', semana: 'Tu semana', salida: 'Tu salida' },
    notes: {
      hoy: 'Lo que toca, por dónde vas y qué sigue.',
      semana: 'Todos tus deportes, día por día.',
      salida: 'Lo que toca de tu plan, y grabar.',
    },
    /** Lo que se ve en las muestras. */
    sample: { day: 'Pecho/Espalda', next: 'Press de pecho', outing: 'Suave,\n4\u00a0km' },
    put: 'Poner en la pantalla de inicio',
    byHand:
      'Tu celular no deja ponerlo desde aquí. Mantén presionada la pantalla de inicio, toca «Widgets» y busca Fortka.',
  },
};
