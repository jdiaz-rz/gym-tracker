// Copia de seguridad: formato del archivo, validación y cuándo recordar hacerla. Funciones puras.
import type { Dict } from '@/i18n/es';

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
  'drop_set',
  'warmup_set',
  'planned_day',
  'week_routine',
  'cycle_mark',
  'deload',
  'body_weight',
  'body_measure',
  'discomfort',
  'discomfort_level',
  'discomfort_exercise',
  'indication',
  'day_extra',
  'day_item',
  'goal',
  'plateau_answer',
  'outing',
  'outing_track',
  'outing_interval',
  'outing_plan',
  'outing_plan_change',
  'watch_workout',
  'watch_outing',
  'exercise_note',
  'day_note',
] as const;
/** Las fotos del cuerpo van solo si la persona lo marca, y no están en la base de siempre (`db/body-photos.ts`). */
export const PHOTO_TABLE = 'body_photo';
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type Row = Record<string, string | number | null>;

export type Backup = {
  format: typeof BACKUP_FORMAT;
  version: number;
  /** Versión del esquema de la base (PRAGMA user_version) con que se hizo. */
  schemaVersion: number;
  /** Momento de la copia (ISO). */
  exportedAt: string;
  tables: Partial<Record<BackupTable | typeof PHOTO_TABLE, Row[]>>;
};

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

/** Lee el texto de un archivo de copia y comprueba que se pueda importar en esta versión de la app. */
export function parseBackup(text: string, currentSchema: number, t: Dict): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: t.errors.unreadable };
  }
  if (typeof data !== 'object' || data === null) return { ok: false, error: t.errors.notBackup };
  const b = data as Partial<Backup>;
  if (b.format !== BACKUP_FORMAT || typeof b.tables !== 'object' || b.tables === null) {
    return { ok: false, error: t.errors.notBackup };
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION || typeof b.schemaVersion !== 'number') {
    return {
      ok: false,
      error: t.errors.newerBackup,
    };
  }
  if (b.schemaVersion > currentSchema) {
    return {
      ok: false,
      error: t.errors.newerBackup,
    };
  }
  for (const [name, rows] of Object.entries(b.tables)) {
    if ((name !== PHOTO_TABLE && !(BACKUP_TABLES as readonly string[]).includes(name)) || !Array.isArray(rows)) {
      return { ok: false, error: t.errors.unknownData };
    }
    if (rows.some((r) => typeof r !== 'object' || r === null || Array.isArray(r))) {
      return { ok: false, error: t.errors.badRows };
    }
  }
  if (!Array.isArray(b.tables.exercise) || b.tables.exercise.length === 0) {
    return { ok: false, error: t.errors.noCatalog };
  }
  return { ok: true, backup: b as Backup };
}

export type BackupSummary = {
  sets: number;
  sessions: number;
  goals: number;
  photos: number;
  outings: number;
  measures: number;
  lastSession: string | null;
};

/** Lo que trae una copia, para mostrarlo antes de importar. */
export function backupSummary(b: Backup): BackupSummary {
  const sessions = (b.tables.session ?? []).map((r) => String(r.date)).sort();
  return {
    sets: b.tables.exercise_set?.length ?? 0,
    sessions: sessions.length,
    goals: b.tables.goal?.length ?? 0,
    photos: b.tables.variant_photo?.length ?? 0,
    outings: b.tables.outing?.length ?? 0,
    measures: b.tables.body_measure?.length ?? 0,
    lastSession: sessions.at(-1) ?? null,
  };
}

/** fortka-copia-2026-12-20.json; con contraseña, fortka-copia-2026-12-20-cerrada.json, para saber cuáles la tienen. */
export function backupFileName(date: string, locked = false): string {
  return `fortka-copia-${date}${locked ? '-cerrada' : ''}.json`;
}

export const REMIND_AFTER_DAYS = 14;
export const SNOOZE_DAYS = 3;

/**
 * ¿Recordar hacer una copia? Si hay series o salidas anotadas después de la última copia (o nunca se hizo) y ya pasaron
 * 14 días desde esa copia (o desde lo primero que se anotó). "Ahora no" lo calla unos días.
 */
export function shouldRemind(input: {
  today: string;
  /** Fecha AAAA-MM-DD de la última copia, o null. */
  lastBackup: string | null;
  /** Fecha de la primera serie o salida, o null si no hay. */
  firstSet: string | null;
  /** Hay series o salidas anotadas después de la última copia. */
  newSets: boolean;
  /** Fecha hasta la que se calló el aviso, o null. */
  snoozedUntil: string | null;
  /** Cada cuántos días. */
  every?: number;
}): boolean {
  if (!input.newSets || input.firstSet === null) return false;
  if (input.snoozedUntil !== null && input.today < input.snoozedUntil) return false;
  const since = input.lastBackup ?? input.firstSet;
  return daysBetween(since, input.today) >= (input.every ?? REMIND_AFTER_DAYS);
}
