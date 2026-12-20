// Copia de seguridad: formato del archivo, validación y cuándo recordar hacerla. Funciones puras.
import { daysBetween } from './records';

export const BACKUP_FORMAT = 'gym-copia';
export const BACKUP_VERSION = 1;

/** Tablas con datos de la persona, de padres a hijos (orden para insertar; al revés para borrar). */
export const BACKUP_TABLES = [
  'exercise',
  'variant',
  'variant_photo',
  'setting',
  'routine',
  'routine_day',
  'scheduled_exercise',
  'scheduled_option',
  'session',
  'exercise_set',
  'planned_day',
  'day_extra',
  'day_item',
  'goal',
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type Row = Record<string, string | number | null>;

export type Backup = {
  format: typeof BACKUP_FORMAT;
  version: number;
  /** Versión del esquema de la base (PRAGMA user_version) con que se hizo. */
  schemaVersion: number;
  /** Momento de la copia (ISO). */
  exportedAt: string;
  tables: Partial<Record<BackupTable, Row[]>>;
};

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

/** Lee el texto de un archivo de copia y comprueba que se pueda importar en esta versión de la app. */
export function parseBackup(text: string, currentSchema: number): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es una copia de la app (no se pudo leer).' };
  }
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'El archivo no es una copia de la app.' };
  const b = data as Partial<Backup>;
  if (b.format !== BACKUP_FORMAT || typeof b.tables !== 'object' || b.tables === null) {
    return { ok: false, error: 'El archivo no es una copia de la app.' };
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION || typeof b.schemaVersion !== 'number') {
    return {
      ok: false,
      error: 'La copia es de una versión más nueva de la app. Actualiza la app y vuelve a intentar.',
    };
  }
  if (b.schemaVersion > currentSchema) {
    return {
      ok: false,
      error: 'La copia es de una versión más nueva de la app. Actualiza la app y vuelve a intentar.',
    };
  }
  for (const [name, rows] of Object.entries(b.tables)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(name) || !Array.isArray(rows)) {
      return { ok: false, error: 'La copia está dañada: tiene datos que la app no reconoce.' };
    }
    if (rows.some((r) => typeof r !== 'object' || r === null || Array.isArray(r))) {
      return { ok: false, error: 'La copia está dañada: tiene filas que no se pueden leer.' };
    }
  }
  if (!Array.isArray(b.tables.exercise) || b.tables.exercise.length === 0) {
    return { ok: false, error: 'La copia está incompleta: no trae el catálogo de ejercicios.' };
  }
  return { ok: true, backup: b as Backup };
}

/** Lo que trae una copia, para mostrarlo antes de importar. */
export function backupSummary(b: Backup): {
  sets: number;
  sessions: number;
  goals: number;
  photos: number;
  lastSession: string | null;
} {
  const sessions = (b.tables.session ?? []).map((r) => String(r.date)).sort();
  return {
    sets: b.tables.exercise_set?.length ?? 0,
    sessions: sessions.length,
    goals: b.tables.goal?.length ?? 0,
    photos: b.tables.variant_photo?.length ?? 0,
    lastSession: sessions.at(-1) ?? null,
  };
}

/** Nombre del archivo: gym-copia-2026-12-20.json */
export function backupFileName(date: string): string {
  return `${BACKUP_FORMAT}-${date}.json`;
}

export const REMIND_AFTER_DAYS = 14;
export const SNOOZE_DAYS = 3;

/**
 * ¿Recordar hacer una copia? Si hay series anotadas después de la última copia (o nunca se hizo) y ya pasaron
 * 14 días desde esa copia (o desde la primera serie). "Ahora no" lo calla unos días.
 */
export function shouldRemind(input: {
  today: string;
  /** Fecha AAAA-MM-DD de la última copia, o null. */
  lastBackup: string | null;
  /** Fecha de la primera serie anotada, o null si no hay. */
  firstSet: string | null;
  /** Hay series anotadas después de la última copia. */
  newSets: boolean;
  /** Fecha hasta la que se calló el aviso, o null. */
  snoozedUntil: string | null;
}): boolean {
  if (!input.newSets || input.firstSet === null) return false;
  if (input.snoozedUntil !== null && input.today < input.snoozedUntil) return false;
  const since = input.lastBackup ?? input.firstSet;
  return daysBetween(since, input.today) >= REMIND_AFTER_DAYS;
}
