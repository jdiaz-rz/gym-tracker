// Catálogo: ejercicios y sus variantes (ver CONTEXT.md).
import { type Muscle, type Zone, ZONES, zoneOf } from './anatomy';
import type { WeightUnit } from './units';

export type ExerciseKind = 'compuesto' | 'aislamiento';

export const EQUIPMENT = {
  barra: 'Barra',
  barra_ez: 'Barra EZ',
  mancuernas: 'Mancuernas',
  maquina: 'Máquina',
  polea: 'Polea',
  smith: 'Máquina Smith',
  discos: 'Discos',
  peso_corporal: 'Peso corporal',
} as const;
export type Equipment = keyof typeof EQUIPMENT;

/** Las que son una máquina del gimnasio, y no una barra o unas mancuernas. */
export const isMachine = (e: Equipment) => e === 'maquina' || e === 'polea' || e === 'smith';

export type Exercise = {
  id: string;
  name: string;
  /** Otros nombres con los que se busca (ej. "isquios sentado"). */
  aliases: string[];
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  kind: ExerciseKind;
  isCustom: boolean;
  /** Sus series se miden en segundos y no en repeticiones. */
  timed?: boolean;
};

export type Variant = {
  /** Borrada pero con series: solo se ve en el historial. */
  archived: boolean;
  id: string;
  exerciseId: string;
  name: string;
  equipment: Equipment;
  unit: WeightUnit;
  /** Incremento mínimo de carga, expresado en la unidad de la variante. */
  increment: number;
  /** El peso más alto que trae la máquina, en su unidad; null si no se ha dicho. */
  maxLoad: number | null;
  isDefault: boolean;
  photoUri: string | null;
  isCustom: boolean;
  /** Una mancuerna en cada mano: la carga anotada es la de una y el total se muestra aparte. */
  dumbbellPair: boolean;
  /** Marca de la máquina, si la escribió. */
  brand: string | null;
  /** La variante de fábrica de la que se copió o a la que se parece; si no, ella misma. De ahí salen su 3D y su rango. */
  like: string;
  /** Otra variante de fábrica elegida solo por su dibujo en 3D; null si usa el suyo. No cambia el rango. */
  drawing: string | null;
  /** Como su ejercicio: se mide por tiempo. */
  timed?: boolean;
};

/** «Máquina» → «Máquina 2», o el número que siga libre. */
export function copyName(name: string, taken: string[]): string {
  const used = new Set(taken.map((x) => normalize(x)));
  const stem = name.replace(/\s+\d+$/, '');
  let n = 2;
  while (used.has(normalize(`${stem} ${n}`))) n += 1;
  return `${stem} ${n}`;
}

/**
 * ¿Es una máquina asistida (dominadas o fondos con ayuda)? Ahí más peso es más ayuda: mejorar es usar menos.
 * Las propias se reconocen por el nombre. Por tiempo no hay ayuda que valga: ahí se compara lo que se aguanta.
 */
export function isAssisted(v: Pick<Variant, 'id' | 'name' | 'timed'>): boolean {
  if (v.timed) return false;
  return v.id.endsWith('.asistida') || /asistid|assisted/i.test(v.name);
}

/** Incremento mínimo por defecto según el equipo y la unidad. */
export function defaultIncrement(equipment: Equipment, unit: WeightUnit): number {
  const kg: Record<Equipment, number> = {
    barra: 2.5,
    barra_ez: 2.5,
    mancuernas: 2,
    maquina: 5,
    polea: 2.5,
    smith: 2.5,
    discos: 2.5,
    peso_corporal: 2.5,
  };
  const lb: Record<Equipment, number> = {
    barra: 5,
    barra_ez: 5,
    mancuernas: 5,
    maquina: 10,
    polea: 5,
    smith: 5,
    discos: 5,
    peso_corporal: 5,
  };
  return (unit === 'kg' ? kg : lb)[equipment];
}

/** Normaliza para buscar: minúsculas, sin diacríticos ("Jalón" → "jalon") ni apóstrofos ("Farmer’s" → "farmers"). */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesSearch(exercise: Pick<Exercise, 'name' | 'aliases'>, query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize([exercise.name, ...exercise.aliases].join(' '));
  return words.every((w) => haystack.includes(w));
}

export type ZoneGroup<T> = { zone: Zone; items: T[] };

/** Agrupa por zona (en el orden fijo de ZONES) y ordena alfabéticamente dentro de cada zona. */
export function groupByZone<T extends Pick<Exercise, 'name' | 'primaryMuscle'>>(exercises: T[]): ZoneGroup<T>[] {
  return ZONES.map((zone) => ({
    zone,
    items: exercises.filter((e) => zoneOf(e.primaryMuscle) === zone).sort((a, b) => a.name.localeCompare(b.name, 'es')),
  })).filter((g) => g.items.length > 0);
}
