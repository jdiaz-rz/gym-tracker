// En iPhone, la carpeta que se eligió para la copia automática y los archivos que ha dejado ahí. Son ajustes de este celular:
// no van en una copia (`exportData`) ni los cambia importar una (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import type { PickedFolder } from '../../modules/copy-folder';
import { getSetting, setSetting } from './settings';

const FOLDER = 'backup_auto_folder';
const FILES = 'backup_auto_files';
export const FOLDER_KEYS = [FOLDER, FILES];

export async function getAutoFolder(db: SQLiteDatabase): Promise<PickedFolder | null> {
  const saved = await getSetting(db, FOLDER);
  return saved === null ? null : (JSON.parse(saved) as PickedFolder);
}

/** Si es otra carpeta, lo que quedó en la anterior ya no se toca. */
export async function setAutoFolder(db: SQLiteDatabase, folder: PickedFolder): Promise<void> {
  const same = (await getAutoFolder(db))?.path === folder.path;
  await setSetting(db, FOLDER, JSON.stringify(folder));
  if (!same) await setAutoFiles(db, []);
}

export const renewAutoFolder = (db: SQLiteDatabase, folder: PickedFolder) =>
  setSetting(db, FOLDER, JSON.stringify(folder));

/** Los que guardó esta instalación. Solo esos se borran. */
export const getAutoFiles = async (db: SQLiteDatabase) => JSON.parse((await getSetting(db, FILES)) ?? '[]') as string[];
export const setAutoFiles = (db: SQLiteDatabase, names: string[]) => setSetting(db, FILES, JSON.stringify(names));
