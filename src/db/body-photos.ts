// Las fotos del cuerpo, en su propia base: así la copia de Google de Android las puede dejar por fuera
// (`plugins/private-photos.js`), igual que la de iCloud en iPhone (`modules/no-backup`), y la copia de datos solo las lleva si la persona lo marca.
import * as Crypto from 'expo-crypto';
import { type SQLiteDatabase, defaultDatabaseDirectory, openDatabaseAsync } from 'expo-sqlite';

import type { Row } from '@/domain/backup';
import { type BodyPhoto, POSES, type Pose } from '@/domain/body-log';
import { IPHONE } from '@/i18n/device';

import { NoBackup } from '../../modules/no-backup';

/** El plugin la nombra igual. */
export const PHOTOS_DB = 'body-photos.db';

/** En iPhone van en una carpeta aparte, marcada para que iCloud no la copie. Si no se puede marcar, no se abren. */
async function iphoneFolder(): Promise<string> {
  if (!NoBackup) throw new Error('sin carpeta privada');
  const folder = `${defaultDatabaseDirectory}/private`;
  await NoBackup.exclude(folder);
  return folder;
}

let opened: Promise<SQLiteDatabase> | null = null;
const open = () =>
  (opened ??= (async () => {
    const db = await openDatabaseAsync(PHOTOS_DB, undefined, IPHONE ? await iphoneFolder() : undefined);
    // Con `secure_delete`, lo borrado se tapa con ceros y no queda en el archivo.
    await db.execAsync(`
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS body_photo (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        pose TEXT NOT NULL,
        jpeg TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE (date, pose)
      );
    `);
    return db;
  })());

export const listPhotos = async (): Promise<BodyPhoto[]> =>
  (await open()).getAllAsync<BodyPhoto>(`SELECT id, date, pose FROM body_photo ORDER BY date, pose`);

export async function countPhotos(): Promise<number> {
  return (await (await open()).getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM body_photo`))?.n ?? 0;
}

/** La imagen, en base64 sin prefijo. */
export async function readPhoto(id: string): Promise<string | null> {
  const row = await (await open()).getFirstAsync<{ jpeg: string }>(`SELECT jpeg FROM body_photo WHERE id = ?`, id);
  return row?.jpeg ?? null;
}

/** Una por fecha y posición: la nueva reemplaza a la que había. */
export async function addPhoto(date: string, pose: Pose, jpeg: string): Promise<void> {
  await (
    await open()
  ).runAsync(
    `INSERT OR REPLACE INTO body_photo (id, date, pose, jpeg, created_at) VALUES (?, ?, ?, ?, ?)`,
    Crypto.randomUUID(),
    date,
    pose,
    jpeg,
    new Date().toISOString(),
  );
}

export async function deletePhoto(id: string): Promise<void> {
  await (await open()).runAsync(`DELETE FROM body_photo WHERE id = ?`, id);
}

export async function erasePhotos(): Promise<void> {
  await (await open()).runAsync(`DELETE FROM body_photo`);
}

/** Para la copia de datos, solo si la persona lo marca. */
export const exportPhotos = async (): Promise<Row[]> =>
  (await open()).getAllAsync<Row>(`SELECT id, date, pose, jpeg, created_at FROM body_photo ORDER BY date`);

const isPhoto = (r: Row): boolean =>
  ['id', 'date', 'pose', 'jpeg', 'created_at'].every((k) => typeof r[k] === 'string') &&
  (POSES as readonly string[]).includes(String(r.pose));

/** Las de una copia se suman a las que hay: ninguna se pierde al importar. Devuelve cuántas entraron. */
export async function importPhotos(rows: Row[]): Promise<number> {
  const db = await open();
  let added = 0;
  await db.withTransactionAsync(async () => {
    for (const r of rows.filter(isPhoto)) {
      const done = await db.runAsync(
        `INSERT OR IGNORE INTO body_photo (id, date, pose, jpeg, created_at) VALUES (?, ?, ?, ?, ?)`,
        r.id,
        r.date,
        r.pose,
        r.jpeg,
        r.created_at,
      );
      added += done.changes;
    }
  });
  return added;
}
