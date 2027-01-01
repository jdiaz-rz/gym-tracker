// Copia de seguridad: exportar todo, importar reemplazando (con lo anterior guardado para deshacer) y el aviso.
import type { SQLiteDatabase } from 'expo-sqlite';

import { OUTSIDE_AFTER_DAYS } from '@/domain/auto-backup';
import {
  BACKUP_FORMAT,
  BACKUP_TABLES,
  BACKUP_VERSION,
  type Backup,
  type BackupSummary,
  type Row,
  shouldRemind,
} from '@/domain/backup';
import { localDate } from '@/domain/logging';
import { daysBetween } from '@/domain/records';

import { fixCatalog, markTimed } from './catalog-fixes';
import { storeRoutineTextsInSpanish } from './factory-names';
import { linkVariants } from './machine-ease';
import { fixRestRanges } from './rest';
import { FOLDER_KEYS, getAutoFolder } from './auto-folder';
import { getAutoBackup, keepingOwn } from './auto-backup';
import { LOCK_KEYS } from './backup-lock';
import { CLOUD_KEYS, getCloudState } from './cloud-code';
import { getSetting, setSetting } from './settings';

export async function schemaVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/** Todos los datos de la persona, tabla por tabla. */
export async function exportData(db: SQLiteDatabase, nowIso: string): Promise<Backup> {
  const tables: Backup['tables'] = {};
  for (const t of BACKUP_TABLES) tables[t] = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
  // Lo que abre las copias (la llave y el código de la nube) no puede ir en una. La carpeta de la automática es de este celular.
  tables.setting = tables.setting!.filter(
    (r) => ![...LOCK_KEYS, ...CLOUD_KEYS, ...FOLDER_KEYS].includes(String(r.key)),
  );
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schemaVersion: await schemaVersion(db),
    exportedAt: nowIso,
    tables,
  };
}

/** Lo que hay ahora en la app, para compararlo con una copia antes de importarla. */
export async function currentSummary(db: SQLiteDatabase): Promise<BackupSummary> {
  const row = await db.getFirstAsync<BackupSummary>(
    `SELECT (SELECT COUNT(*) FROM exercise_set) AS sets, (SELECT COUNT(*) FROM session) AS sessions,
            (SELECT COUNT(*) FROM goal) AS goals, (SELECT COUNT(*) FROM variant_photo) AS photos,
            (SELECT COUNT(*) FROM outing) AS outings, (SELECT COUNT(*) FROM body_measure) AS measures, (SELECT MAX(date) FROM session) AS lastSession`,
  );
  return row!;
}

/** Anota que se hizo una copia (para "Última copia" y el aviso). `outside`: se compartió, puede estar fuera del celular. */
export async function markExported(db: SQLiteDatabase, nowIso: string, outside = false): Promise<void> {
  await setSetting(db, 'backup_last', nowIso);
  if (outside) await setSetting(db, 'backup_shared', nowIso);
  await db.runAsync(`DELETE FROM setting WHERE key = 'backup_snooze'`);
}

/**
 * Borra todo y escribe lo de la copia. Solo se copian las columnas que existen en esta versión: una copia
 * vieja sin columnas nuevas toma los valores por defecto. Debe ir dentro de una transacción.
 */
async function replaceAll(db: SQLiteDatabase, backup: Backup): Promise<void> {
  for (const t of [...BACKUP_TABLES].reverse()) await db.runAsync(`DELETE FROM ${t}`);
  for (const t of BACKUP_TABLES) {
    const rows = backup.tables[t] ?? [];
    if (rows.length === 0) continue;
    const columns = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
    for (const row of rows) {
      const keys = Object.keys(row).filter((k) => columns.has(k));
      if (keys.length === 0) continue;
      await db.runAsync(
        `INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
        ...keys.map((k) => row[k]),
      );
    }
  }
}

/**
 * Reemplaza los datos por los de la copia. Antes guarda lo que había para poder deshacerlo. Si algo falla,
 * no cambia nada. La copia cuenta como hecha en su fecha (los datos importados ya están respaldados).
 */
export async function importData(db: SQLiteDatabase, backup: Backup, nowIso: string): Promise<void> {
  const before = await exportData(db, nowIso);
  await db.withTransactionAsync(async () => {
    await keepingOwn(db, () => replaceAll(db, backup));
    // Una copia de una versión vieja trae el catálogo y las rutinas de antes.
    await fixCatalog(db);
    await markTimed(db);
    await linkVariants(db);
    await fixRestRanges(db);
    await storeRoutineTextsInSpanish(db);
    await db.runAsync(
      `INSERT OR REPLACE INTO backup_snapshot (id, created_at, data) VALUES (1, ?, ?)`,
      nowIso,
      JSON.stringify(before),
    );
    await setSetting(db, 'backup_last', backup.exportedAt);
  });
}

/** Cuándo se importó la última copia que se puede deshacer, o null. */
export async function getSnapshotDate(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ created_at: string }>(`SELECT created_at FROM backup_snapshot WHERE id = 1`);
  return row?.created_at ?? null;
}

/** Vuelve a como estaba antes de la última importación. */
export async function undoImport(db: SQLiteDatabase): Promise<boolean> {
  const row = await db.getFirstAsync<{ data: string }>(`SELECT data FROM backup_snapshot WHERE id = 1`);
  if (!row) return false;
  const before = JSON.parse(row.data) as Backup;
  await db.withTransactionAsync(async () => {
    await keepingOwn(db, () => replaceAll(db, before));
    await db.runAsync(`DELETE FROM backup_snapshot`);
  });
  return true;
}

/** Cambia lo guardado para deshacer la importación, si hay (para que un borrado no vuelva al deshacer). */
export async function editSnapshot(db: SQLiteDatabase, change: (tables: Backup['tables']) => void): Promise<void> {
  const row = await db.getFirstAsync<{ data: string }>(`SELECT data FROM backup_snapshot WHERE id = 1`);
  if (!row) return;
  const saved = JSON.parse(row.data) as Backup;
  change(saved.tables);
  await db.runAsync(`UPDATE backup_snapshot SET data = ? WHERE id = 1`, JSON.stringify(saved));
}

/** La fecha de la primera serie o salida, o null si no hay. */
export async function firstRecord(db: SQLiteDatabase): Promise<string | null> {
  const first = await db.getFirstAsync<{ date: string | null }>(
    `SELECT MIN(date) AS date FROM (
       SELECT se.date FROM exercise_set st JOIN session se ON se.id = st.session_id
       UNION ALL SELECT date FROM outing
     )`,
  );
  return first?.date ?? null;
}

export type BackupStatus = {
  lastBackup: string | null;
  remind: boolean;
  /** Con la automática prendida solo se recuerda guardar una fuera del celular; `shared`, la última que se compartió. */
  outside: { shared: string | null } | null;
  /** La automática está en este mismo celular y hace rato no se guarda otra por fuera. */
  onlyHere: boolean;
};

/** Última copia (ISO) y si toca recordarla en Hoy. */
export async function getBackupStatus(db: SQLiteDatabase, today: string): Promise<BackupStatus> {
  const lastBackup = await getSetting(db, 'backup_last');
  const auto = await getAutoBackup(db);
  const shared = auto.on ? await getSetting(db, 'backup_shared') : null;
  /** La que cuenta para el aviso. */
  const counted = auto.on ? (shared ?? auto.since) : lastBackup;
  /** Ya queda fuera del celular: no hay nada que recordar. */
  const inCloud = (await getCloudState(db)).last;
  const away =
    (auto.on && auto.last !== null && !!(await getAutoFolder(db))?.cloud) ||
    (inCloud !== null && daysBetween(localDate(new Date(inCloud)), today) < OUTSIDE_AFTER_DAYS);
  const snoozedUntil = await getSetting(db, 'backup_snooze');
  const firstSet = await firstRecord(db);
  const newer = await db.getFirstAsync<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM exercise_set WHERE created_at > ?) +
            (SELECT COUNT(*) FROM outing WHERE created_at > ?) AS n`,
    counted ?? '',
    counted ?? '',
  );
  return {
    lastBackup,
    outside: auto.on ? { shared } : null,
    onlyHere:
      auto.on === true &&
      !away &&
      (shared === null || daysBetween(localDate(new Date(shared)), today) >= OUTSIDE_AFTER_DAYS),
    remind:
      !away &&
      shouldRemind({
        today,
        lastBackup: counted ? localDate(new Date(counted)) : null,
        firstSet,
        newSets: (newer?.n ?? 0) > 0,
        snoozedUntil,
        every: auto.on ? OUTSIDE_AFTER_DAYS : undefined,
      }),
  };
}

/** "Ahora no": calla el aviso unos días. Con null, vuelve a salir. */
export async function snoozeReminder(db: SQLiteDatabase, until: string | null): Promise<void> {
  if (until) await setSetting(db, 'backup_snooze', until);
  else await db.runAsync(`DELETE FROM setting WHERE key = 'backup_snooze'`);
}

/** Ya hay alguna serie o salida: antes de eso no hay qué copiar. */
export async function hasTrained(db: SQLiteDatabase): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT (EXISTS (SELECT 1 FROM exercise_set) OR EXISTS (SELECT 1 FROM outing)) AS n`,
  );
  return row?.n === 1;
}
