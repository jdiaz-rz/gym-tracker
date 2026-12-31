// Copia automática: un archivo por día en una carpeta del celular. Funciones puras.
import type { Backup } from './backup';

/** Días con cambios que se conservan. */
export const AUTO_KEEP = 5;
/** Con la automática prendida, cada cuánto se recuerda guardar una fuera del celular. */
export const OUTSIDE_AFTER_DAYS = 30;

/** Empieza distinto que las que guarda la persona, para que al borrar las viejas nunca se toque una de esas. */
export const autoFileName = (date: string) => `fortka-auto-${date}.json`;

/** "fortka-auto-2026-12-27", sin lo que siga. */
const dayOf = (file: string) => file.slice(0, autoFileName('2026-12-27').length - '.json'.length);

/**
 * Con qué nombre guardarla: el de siempre, o con un número si ese ya es de otra instalación (dos iPhone con la misma
 * carpeta, o uno nuevo). `there`: lo que hay en la carpeta. `mine`: lo que guardó esta.
 */
export function freeName(name: string, there: string[], mine: string[]): string {
  let free = name;
  for (let n = 2; there.includes(free) && !mine.includes(free); n++) free = `${dayOf(name)}-${n}.json`;
  return free;
}

/** Las de esta instalación que sobran al guardar `saved`: otra del mismo día y las de antes de los últimos `keep` días. */
export function spareFiles(saved: string, mine: string[], keep: number): string[] {
  const days = [...new Set([...mine, saved].map(dayOf))].sort().reverse().slice(0, keep);
  return mine.filter((f) => f !== saved && (dayOf(f) === dayOf(saved) || !days.includes(dayOf(f))));
}

/** Ajustes que cambian solos o solo dicen qué se estaba mirando: no son motivo para otra copia. */
const NOT_DATA = [
  'sport',
  'month_seen',
  'body_mode',
  'body_view',
  'machine_3d_loading',
  'machine_3d_open',
  'machine_3d_sheet',
];
const isData = (key: string) => !key.startsWith('backup_') && !NOT_DATA.includes(key);

/** Lo que dice si algo cambió desde la última: los datos, sin la fecha de la copia ni esos ajustes. */
export function comparable({ schemaVersion, tables }: Backup): string {
  return JSON.stringify({
    schemaVersion,
    tables: { ...tables, setting: (tables.setting ?? []).filter((r) => isData(String(r.key))) },
  });
}
