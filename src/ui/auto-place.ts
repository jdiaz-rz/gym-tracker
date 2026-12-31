// Dónde queda la copia automática: en Android 10 o más nuevo, en Descargas > Fortka; en iPhone, en la carpeta que se eligió.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getAutoFiles, getAutoFolder, renewAutoFolder, setAutoFiles, setAutoFolder } from '@/db/auto-folder';
import { freeName, spareFiles } from '@/domain/auto-backup';
import type { Dict } from '@/i18n/es';

import { CopyFolder, type PickedFolder } from '../../modules/copy-folder';
import { Downloads } from '../../modules/downloads';

/** Hay que elegir la carpeta antes de prenderla. */
export const PICKS_FOLDER = CopyFolder !== null;
export const CAN_AUTO_BACKUP = Downloads !== null || PICKS_FOLDER;

/** Guarda la de hoy y deja solo las de los últimos `keep` días; con 0, solo la nueva. */
export async function saveAuto(db: SQLiteDatabase, name: string, text: string, keep: number): Promise<void> {
  if (!CopyFolder) return void (await Downloads!.saveAuto(name, text, keep));
  const folder = await getAutoFolder(db);
  if (!folder) throw new Error('sin carpeta');
  const { names, bookmark } = await CopyFolder.list(folder.bookmark);
  if (bookmark !== folder.bookmark) await renewAutoFolder(db, { ...folder, bookmark });
  const mine = (await getAutoFiles(db)).filter((n) => names.includes(n));
  const saved = freeName(name, names, mine);
  await CopyFolder.write(bookmark, saved, text);
  const all = [...new Set([...mine, saved])];
  // Anotada antes de borrar: si algo se corta, igual se sabe que es de aquí.
  await setAutoFiles(db, all);
  const spare = spareFiles(saved, all, keep);
  try {
    if (spare.length) await CopyFolder.remove(bookmark, spare);
    await setAutoFiles(
      db,
      all.filter((n) => !spare.includes(n)),
    );
  } catch (e) {
    // Una vieja de más no importa, salvo si había que borrarlas todas por estar sin contraseña.
    if (keep === 0) throw e;
  }
}

/** Abre la lista de carpetas del iPhone y recuerda la que se escoja. Falso si se cancela. */
export async function chooseAutoFolder(db: SQLiteDatabase): Promise<boolean> {
  const picked = await CopyFolder!.pick();
  if (picked) await setAutoFolder(db, picked);
  return picked !== null;
}

/**
 * Lo que borra las automáticas. Se pide antes de vaciar la base, que es donde se anota cuáles son, y se corre después.
 * Al correrlo, devuelve la carpeta si el iPhone no dejó y hay que borrarlas a mano.
 */
export async function autoEraser(db: SQLiteDatabase, t: Dict): Promise<() => Promise<string | null>> {
  if (!CopyFolder)
    return async () => {
      await Downloads?.eraseAuto();
      return null;
    };
  const files = await getAutoFiles(db);
  const folder = await getAutoFolder(db);
  return async () => {
    if (!folder || !files.length) return null;
    try {
      await CopyFolder!.remove(folder.bookmark, files);
      return null;
    } catch {
      return folderPath(folder, t);
    }
  };
}

/** "iCloud Drive > Fortka". */
export function folderPath({ name, root, cloud }: PickedFolder, t: Dict): string {
  if (name === 'Fortka') return name;
  const place = root ? (cloud ? 'iCloud Drive' : t.autoBackup.onPhone) : name;
  return `${place} > Fortka`;
}

/** Terminó lo que se hace al salir de la app. */
export const restNow = () => CopyFolder?.rest();
