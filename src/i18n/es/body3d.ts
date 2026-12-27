// Textos del cuerpo en 3D de Progreso.
import type { WorkLevel } from '@/domain/muscle-work';

const series = (n: number) => (n === 1 ? '1 serie' : `${n} series`);

export const body3d = {
  hint: 'Series de esta semana, de lunes a domingo. Gíralo con el dedo y toca un músculo para ver el detalle.',
  hintFlat: 'Series de esta semana, de lunes a domingo. Toca un músculo para ver el detalle.',
  views: { plano: '2D', dibujo: '3D' },
  a11y: 'Tu cuerpo, con cada músculo pintado según sus series de la semana',
  seeBack: 'Ver espalda',
  seeFront: 'Ver frente',
  levels: { 0: 'Nada', 1: '1 a 4 series', 2: '5 a 9', 3: '10 o más' } as Record<WorkLevel, string>,
  show: 'Ver tu cuerpo en 3D',
  closedApp: 'El 3D quedó apagado porque la app se cerró al mostrarlo. Puedes volver a intentarlo.',
  howCounted: 'De lunes a domingo. Dos series de apoyo cuentan como una, y los calentamientos no cuentan.',
  countAs: (sets: string, total: string) => `${sets}, cuentan como ${total}`,
  planLeft: (done: string, of: string) => `Llevas ${done} de las ${of} que pide tu rutina.`,
  planDone: (of: string) => `Ya hiciste las ${of} que pide tu rutina.`,
  ofPlan: (done: string, of: string) => `${done} de ${of}`,
  usual: (n: number) => `Tu promedio es de ${n} por semana.`,
  than: { menos: 'Menos de lo normal para ti.', igual: 'Lo normal para ti.', mas: 'Más de lo normal para ti.' },
  thanShort: { menos: 'Menos de lo normal', igual: 'Lo normal', mas: 'Más de lo normal' },
  descarga: 'Fue una semana de descarga, por eso no se compara.',
  sin_entrenar: 'No entrenaste esa semana.',
  few: 'Quedó por debajo de 5 series. Si quieres que este músculo crezca, suele ayudar hacer alguna más.',
  sets: (direct: number, support: number) =>
    direct + support === 0
      ? 'Sin series'
      : support === 0
        ? series(direct)
        : direct === 0
          ? `${series(support)} de apoyo`
          : `${series(direct)} y ${support} de apoyo`,
  exercises: 'Ver ejercicios',
  exercisesLabel: 'Ver ejercicios de este músculo',
};
