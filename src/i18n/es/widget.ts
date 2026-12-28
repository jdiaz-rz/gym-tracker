// Los widgets de la pantalla de inicio de Android y la página para escogerlos.
import type { OutingKind } from '@/domain/outing-plan';

export const widget = {
  today: 'Hoy',
  rest: 'Descanso',
  restDay: 'Día de descanso',
  skipped: (name: string) => `Saltaste ${name}`,
  skippedDay: 'Día saltado',
  /** «Primero, 4 × 4–6». */
  first: (plan: string) => `Primero, ${plan}`,
  count: (done: number, total: number) => `${done} de ${total} series`,
  finished: 'Listo por hoy',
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
  outing: {
    gymRest: 'Descansas del gimnasio, hoy toca',
    gymDone: 'Gimnasio listo, ahora toca',
    record: 'Grabar',
    notes: {
      suave: 'A un ritmo en el que puedas conversar',
      larga: 'La más larga de tu semana, sin prisa',
      rapida: 'Más rápido de lo normal',
    } as Record<OutingKind, string>,
    easyNotes: { caminata: 'A paso cómodo', ciclismo: 'Sin apurarte, para sumar distancia' },
    ofWeek: (done: number, total: number) => `${done} de ${total === 1 ? '1 salida' : `${total} salidas`} esta semana`,
    count: (done: number, total: number) => `${done} de ${total === 1 ? '1 salida' : `${total} salidas`}`,
    full: (n: number) => `Semana completa, ${n} de ${n}`,
    allDone: (n: number) =>
      n === 1 ? 'Completaste la salida de la semana' : `Completaste las ${n} salidas de la semana`,
    /** En la barra, encima de «3 de 3». */
    week: 'Semana',
    next: (day: string, what: string) => `Próxima: ${day}, ${what}`,
    resting: 'Hoy descansas',
    upcoming: 'Próxima',
    noPlan: 'Sin plan',
    recordOuting: 'Grabar salida',
    last: (amount: string, when: string) => `La última: ${amount}, ${when}`,
    inTime: (time: string) => `en ${time}`,
    timeAt: (time: string, speed: string) => `${time}, a ${speed}`,
    live: {
      /** Al lado del tiempo, debajo de los kilómetros: «km de 4». */
      of: (unit: string, goal: string) => `${unit} de ${goal}`,
      left: (amount: string) => `Faltan ${amount}`,
      reached: 'Completada',
    },
  },
  week: {
    title: 'Esta semana',
    complete: 'Semana completa',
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
