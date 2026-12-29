// Los ejercicios que cuentan en la imagen de un entreno o de un mes: los marcados y lo que suman. Funciones puras.
import type { Muscle } from './anatomy';
import { muscleEdges } from './month';
import { workByMuscle } from './muscle-work';
import { rankSource } from './rank-lifts';
import type { RankNews } from './summary';
import { type WeightUnit } from './units';

type Lift = { weightKg: number; reps: number };

/** Un ejercicio con un equipo: lo que se hizo ese día o ese mes. */
export type GymItem = {
  id: string;
  name: string;
  unit: WeightUnit;
  /** Máquina asistida: más peso es más ayuda, así que no tiene peso máximo. */
  assisted: boolean;
  /** Se mide por tiempo: las repeticiones son segundos. */
  timed: boolean;
  primary: Muscle;
  secondary: Muscle[];
  sets: number;
  kg: number;
  /** La mejor serie, por fuerza. */
  best: Lift | null;
  /** La de más peso, como se anotó. */
  top: Lift | null;
};

export type GymImageData = {
  /** Del entreno o del mes entero: no depende de los ejercicios marcados. */
  minutes: number;
  items: GymItem[];
  /** Los que subieron, en el orden en que se muestran. */
  records: { id: string; set: Lift }[];
} & (
  | {
      kind: 'dia';
      date: string;
      /** El día de la rutina; null si no era de ninguna. */
      name: string | null;
      /** Los rangos que subieron o se sacaron por primera vez. */
      ranks: RankNews[];
    }
  | { kind: 'mes'; year: number; month: number; days: number }
  | { kind: 'anio'; year: number; days: number }
);

export type Picked = {
  items: GymItem[];
  records: { item: GymItem; set: Lift }[];
  rank: RankNews | null;
  muscles: Muscle[];
  sets: number;
  kg: number;
  /** El peso más alto de cada ejercicio, del más pesado al menos. */
  tops: { item: GymItem; set: Lift }[];
  /** Esos pesos sumados; null con menos de dos, que no hay qué sumar. */
  sum: { count: number; kg: number } | null;
  /** Sentadilla, press de banca y peso muerto con barra, sumados. Null si falta alguno. */
  total: number | null;
};

/** Los tres levantamientos del powerlifting. El peso muerto vale en sus dos formas. */
const BIG_THREE = [['sentadilla.barra'], ['press-banca.barra'], ['peso-muerto.barra', 'peso-muerto-sumo.barra']];
/** Cuántos músculos se encienden en la imagen de un mes o de un año. */
const MONTH_MUSCLES = 3;

/** Lo que cuenta la imagen sin los ejercicios que se quitaron. */
export function pickItems(data: GymImageData, out: ReadonlySet<string>): Picked {
  const items = data.items.filter((i) => !out.has(i.id));
  const tops = items
    .flatMap((item) => (item.top && !item.assisted ? [{ item, set: item.top }] : []))
    .sort((a, b) => b.set.weightKg - a.set.weightKg);
  const loaded = tops.filter((t) => t.set.weightKg > 0);
  const three = BIG_THREE.map((ids) => loaded.find((t) => ids.includes(t.item.id))?.set.weightKg ?? 0);
  const muscles =
    data.kind === 'dia'
      ? [...new Set(items.map((i) => i.primary))]
      : muscleEdges(workByMuscle(items))
          .most.slice(0, MONTH_MUSCLES)
          .map((m) => m.muscle);
  const ranked = new Set(items.map((i) => rankSource(i.primary)));
  return {
    items,
    records: data.records.flatMap(({ id, set }) => {
      const item = items.find((i) => i.id === id);
      return item ? [{ item, set }] : [];
    }),
    rank: (data.kind === 'dia' && data.ranks.find((r) => ranked.has(r.muscle))) || null,
    muscles,
    sets: items.reduce((n, i) => n + i.sets, 0),
    kg: Math.round(items.reduce((n, i) => n + i.kg, 0)),
    tops,
    sum: loaded.length > 1 ? { count: loaded.length, kg: loaded.reduce((n, t) => n + t.set.weightKg, 0) } : null,
    total: three.every((kg) => kg > 0) ? three.reduce((a, b) => a + b, 0) : null,
  };
}

/** En libras solo si todos se anotan así: la suma tiene que cuadrar con lo que se ve. */
export const sharedUnit = (items: GymItem[]): WeightUnit =>
  items.length > 0 && items.every((i) => i.unit === 'lb') ? 'lb' : 'kg';
