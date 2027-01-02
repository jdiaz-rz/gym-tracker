// Las dos partes de la copia en la nube: la abierta, que vuelve con solo entrar a la cuenta, y la cerrada, que pide el
// código de recuperación (`docs/adr/0005`). Lo que no esté en `OPEN` va cerrado. Funciones puras.
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup, type BackupTable, type Row } from './backup';

/** Las columnas de cada tabla que el servidor puede leer. */
export const OPEN: Partial<Record<BackupTable, string>> = {
  exercise: 'id name aliases primary_muscle secondary_muscles kind is_custom archived created_at timed',
  variant:
    'id exercise_id name equipment unit increment is_default is_custom archived sort_order created_at dumbbell_pair ' +
    'setup_levels brand like_id ease drawing_id max_load',
  setting: 'key value',
  routine: 'id name mode is_custom created_at',
  routine_day: 'id routine_id position name weekday rest_after',
  scheduled_exercise:
    'id routine_day_id position option_mode sets reps_min reps_max effort rir_min rir_max rest_min_sec rest_max_sec ' +
    'superset_group rest_sec drop_last',
  scheduled_option: 'scheduled_exercise_id position exercise_id',
  session: 'id date routine_day_id created_at deload',
  exercise_set: 'id session_id scheduled_exercise_id exercise_id variant_id weight_kg reps rir created_at',
  drop_set: 'id set_id position weight_kg reps created_at',
  warmup_set: 'id date exercise_id variant_id weight_kg reps rir created_at',
  planned_day: 'week_start routine_day_id date mark',
  week_routine: 'week_start routine_id',
  cycle_mark: 'date routine_day_id kind created_at',
  deload: 'start end cycle_days created_at',
  day_extra: 'date scheduled_exercise_id position',
  day_item:
    'date id routine_day_id position scheduled_exercise_id exercise_id sets reps_min reps_max effort rir_min rir_max ' +
    'rest_sec pair drop_last later',
  goal: 'id variant_id target_kg deadline created_on start_kg created_at target_sec start_sec',
  plateau_answer: 'variant_id answered_on after_date kind',
  outing: 'id sport date duration_sec distance_m climb_m created_at',
  outing_interval: 'outing_id plan ends',
  outing_plan: 'sport weekday kind distance_m duration_sec since',
  outing_plan_change: 'sport week_start weekday date skipped kind distance_m duration_sec',
};

/** Los ajustes que hacen falta para seguir entrenando igual. Los demás van cerrados. */
export const OPEN_SETTINGS = [
  'active_routine',
  'next_routine',
  'rotation',
  'rest_normal',
  'rest_autostart',
  'deload_every',
  'deload_mode',
  'deload_since',
  'streak_goal',
  'streak_paused',
  'welcome_done',
];

/** Columnas cerradas de una tabla abierta: por cada fila que tenga algo, su puesto y sus valores. */
type HiddenColumns = { names: string[]; rows: [number, Row[string][]][] };

export type OpenPart = Pick<Backup, 'schemaVersion' | 'tables'>;
export type ClosedPart = {
  /** Tablas (o filas) que van enteras en la cerrada. */
  tables: Backup['tables'];
  columns: Partial<Record<BackupTable, HiddenColumns>>;
};

const pick = (row: Row, names: string[]): Row => Object.fromEntries(names.map((n) => [n, row[n]]));

export function splitBackup(backup: Backup): { open: OpenPart; closed: ClosedPart } {
  const open: Backup['tables'] = {};
  const closed: ClosedPart = { tables: {}, columns: {} };
  for (const [name, all] of Object.entries(backup.tables) as [BackupTable, Row[]][]) {
    const allowed = OPEN[name]?.split(' ');
    if (!allowed) {
      closed.tables[name] = all;
      continue;
    }
    let rows = all;
    if (name === 'setting') {
      rows = all.filter((r) => OPEN_SETTINGS.includes(String(r.key)));
      closed.tables.setting = all.filter((r) => !OPEN_SETTINGS.includes(String(r.key)));
    }
    const names = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const hidden = names.filter((n) => !allowed.includes(n));
    const shown = names.filter((n) => allowed.includes(n));
    open[name] = rows.map((r) => pick(r, shown));
    if (hidden.length === 0) continue;
    closed.columns[name] = {
      names: hidden,
      rows: rows.flatMap((r, i) => {
        const values = hidden.map((n) => r[n] ?? null);
        return values.some((v) => v !== null) ? [[i, values] as [number, Row[string][]]] : [];
      }),
    };
  }
  return { open: { schemaVersion: backup.schemaVersion, tables: open }, closed };
}

/** Vuelve a armar la copia de siempre. Sin la parte cerrada (se perdió el código), lo de esa parte queda vacío. */
export function joinBackup(open: OpenPart, closed: ClosedPart | null, exportedAt: string): Backup {
  // De la abierta solo se recibe lo que la app pone ahí, aunque el servidor mande otra cosa.
  const tables: Backup['tables'] = Object.fromEntries(Object.entries(open.tables).filter(([name]) => name in OPEN));
  if (tables.setting) tables.setting = tables.setting.filter((r) => OPEN_SETTINGS.includes(String(r.key)));
  for (const [name, { names, rows }] of Object.entries(closed?.columns ?? {}) as [BackupTable, HiddenColumns][]) {
    const values = new Map(rows);
    tables[name] = (open.tables[name] ?? []).map((row, i) => ({
      ...row,
      ...Object.fromEntries(names.map((n, k) => [n, values.get(i)?.[k] ?? null])),
    }));
  }
  for (const [name, rows] of Object.entries(closed?.tables ?? {}) as [BackupTable, Row[]][]) {
    tables[name] = [...(tables[name] ?? []), ...rows];
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, schemaVersion: open.schemaVersion, exportedAt, tables };
}
