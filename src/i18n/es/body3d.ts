// Textos del cuerpo en 3D de Progreso.
import type { Trend, WorkLevel } from '@/domain/muscle-work';

const series = (n: number) => (n === 1 ? '1 serie' : `${n} series`);

export const body3d = {
  title: 'Tu cuerpo',
  hint: 'Series de los últimos 7 días. Gíralo con el dedo y toca un músculo para ver el detalle.',
  hintFlat: 'Series de los últimos 7 días. Toca un músculo para ver el detalle.',
  views: { plano: '2D', dibujo: '3D', real: 'Anatomía real' },
  credit: 'Músculos de BodyParts3D, © The Database Center for Life Science, licencia CC BY 4.0, simplificados.',
  a11y: 'Tu cuerpo, con cada músculo pintado según las series de los últimos 7 días',
  seeBack: 'Ver espalda',
  seeFront: 'Ver frente',
  levels: { 0: 'Nada', 1: '1 a 4 series', 2: '5 a 9', 3: '10 o más' } as Record<WorkLevel, string>,
  show: 'Ver tu cuerpo en 3D',
  closedApp: 'Lo apagamos porque la app se cerró al mostrar un dibujo en 3D. Puedes volver a intentarlo.',
  lastDays: 'Últimos 7 días',
  sets: (direct: number, support: number) =>
    direct + support === 0
      ? 'Sin series'
      : support === 0
        ? series(direct)
        : direct === 0
          ? `${series(support)} de apoyo`
          : `${series(direct)} y ${support} de apoyo`,
  strength: 'Fuerza del último mes, frente a los 2 anteriores',
  noChange: 'Todavía no hay con qué comparar',
  trend: {
    sube: (p) => `Subió ${p} %`,
    igual: () => 'Sigue igual',
    baja: (p) => `Bajó ${p} %`,
  } as Record<Trend, (percent: number) => string>,
  mostDone: 'Lo que más haces y tu récord',
  exercises: 'Ver ejercicios de este músculo',
};
