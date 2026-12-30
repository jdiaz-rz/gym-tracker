// Guardar y abrir el archivo de la copia.
// - Android: guardar directo en Descargas (`modules/downloads`) o compartir (Drive, WhatsApp…). Importar abre el
//   selector del sistema en Descargas, con Drive y demás ubicaciones en su menú (☰).
// - Expo Go y Android 9 o anterior no pueden escribir en Descargas: la primera vez se da permiso sobre Documentos y
//   la app crea ahí la carpeta Fortka; después guarda ahí directo.
// - iPhone: compartir (incluye "Guardar en Archivos"). Navegador: se descarga.
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { exportData, markExported } from '@/db/backup';
import { exportPhotos } from '@/db/body-photos';
import { getSetting, setSetting } from '@/db/settings';
import { PHOTO_TABLE, backupFileName } from '@/domain/backup';
import { localDate } from '@/domain/logging';
import { texts } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { backupText } from '@/ui/backup-lock';

import { Downloads } from '../../modules/downloads';

/** 'device': carpeta del celular (solo Android). 'share': menú de compartir, o descarga en el navegador. */
export type ExportMode = 'share' | 'device';

export const CAN_SAVE_TO_DEVICE = Platform.OS === 'android';
/** Guarda en Descargas sin elegir carpeta; si no se puede, se usa la carpeta elegida. */
export const SAVES_TO_DOWNLOADS = Downloads !== null;

/** Carpetas del almacenamiento interno donde se abren los selectores. */
const STORAGE_URI = 'content://com.android.externalstorage.documents/document/primary%3A';
const DOCUMENTS_URI = `${STORAGE_URI}Documents`;
export const DOWNLOADS_URI = `${STORAGE_URI}Download`;
const JSON_MIME = 'application/json';
const APP_FOLDER = 'Fortka';
const FOLDER_KEY = 'backup_folder';

const isCancel = (e: unknown) => e instanceof Error && /cancel/i.test(e.message);

/** Nombre legible de una carpeta elegida ("Documentos/Fortka"). */
export function folderLabel(uri: string, t: Dict): string {
  const decoded = decodeURIComponent(uri);
  const path = decoded.slice(decoded.lastIndexOf(':') + 1);
  const parts = path.split('/').filter(Boolean).slice(-2);
  return parts.map((s) => t.backup.folders[s] ?? s).join('/') || t.backup.chosenFolder;
}

/** La carpeta guardada, si todavía se puede usar. */
export async function savedFolder(db: SQLiteDatabase): Promise<string | null> {
  if (!CAN_SAVE_TO_DEVICE || SAVES_TO_DOWNLOADS) return null;
  const uri = await getSetting(db, FOLDER_KEY);
  if (!uri) return null;
  try {
    return new Directory(uri).exists ? uri : null;
  } catch {
    return null;
  }
}

/**
 * Pide permiso sobre una carpeta (abre en Documentos), usa o crea dentro la carpeta Fortka y la recuerda.
 * null si se canceló.
 */
async function chooseFolder(db: SQLiteDatabase): Promise<Directory | null> {
  let picked: Directory;
  try {
    picked = await Directory.pickDirectoryAsync(DOCUMENTS_URI);
  } catch (e) {
    if (isCancel(e)) return null;
    throw e;
  }
  let dir = picked;
  if (picked.name !== APP_FOLDER) {
    const existing = picked.list().find((d) => d instanceof Directory && d.name === APP_FOLDER);
    dir = existing instanceof Directory ? existing : picked.createDirectory(APP_FOLDER);
  }
  await setSetting(db, FOLDER_KEY, dir.uri);
  return dir;
}

/**
 * Arma la copia, la guarda o comparte y la anota como hecha. Devuelve el nombre del archivo y, si se guardó en
 * el celular, la carpeta; o null si se canceló al elegir la carpeta. `newFolder` vuelve a pedir la carpeta.
 */
export async function exportBackup(
  db: SQLiteDatabase,
  mode: ExportMode = 'share',
  newFolder = false,
  /** Con las fotos del cuerpo: solo si la persona lo marcó en esta copia. */
  bodyPhotos = false,
): Promise<{ name: string; folder?: string; locked: boolean } | null> {
  const now = new Date();
  const data = await exportData(db, now.toISOString());
  if (bodyPhotos) data.tables[PHOTO_TABLE] = await exportPhotos();
  const { text: json, locked } = await backupText(db, data);
  let name = backupFileName(localDate(now), locked);
  let folder: string | undefined;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: JSON_MIME }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else if (mode === 'device' && Downloads) {
    name = await Downloads.save(name, JSON_MIME, json);
    folder = texts().backup.folders.Download;
  } else if (mode === 'device' && CAN_SAVE_TO_DEVICE) {
    const saved = newFolder ? null : await savedFolder(db);
    const write = async (dir: Directory) => {
      const file = dir.createFile(name, JSON_MIME);
      await file.write(json);
      folder = folderLabel(dir.uri, texts());
    };
    try {
      if (!saved) throw new Error('sin carpeta');
      await write(new Directory(saved));
    } catch {
      // Sin carpeta guardada o ya sin permiso: se elige (una vez) y se guarda ahí.
      const dir = await chooseFolder(db);
      if (!dir) return null;
      await write(dir);
    }
  } else {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    await file.write(json);
    if (!(await Sharing.isAvailableAsync())) throw new Error(texts().backup.noShare);
    await Sharing.shareAsync(file.uri, { mimeType: JSON_MIME, dialogTitle: texts().backup.shareTitle });
  }
  await markExported(db, now.toISOString(), mode === 'share');
  return { name, folder, locked };
}

/** Rato que se le da a la otra app para terminar de recibir lo compartido. */
export const SHARING_MS = 60 * 60_000;

/** Borra las copias e imágenes que quedaron en los temporales de la app al compartirlas: llevan todos los datos y hasta fotos del cuerpo. */
export function forgetSharedCopies(olderThan = 0): void {
  if (Platform.OS === 'web') return;
  try {
    for (const f of Paths.cache.list()) {
      if (!(f instanceof File) || !/^fortka(-copia-.*\.json|\.png)$/.test(f.name)) continue;
      if (Date.now() - (f.info().modificationTime ?? 0) >= olderThan) f.delete();
    }
  } catch {
    // Android limpia los temporales por su cuenta.
  }
}

/** Abre el selector para elegir un archivo de copia y devuelve su texto, o null si se canceló. */
export async function pickBackupText(db: SQLiteDatabase): Promise<string | null> {
  if (Platform.OS === 'android') {
    // Selector del sistema: abre donde se guardan las copias y desde su menú (☰) se va a Drive u otras ubicaciones.
    // Se lee directo del archivo elegido (copiarlo a la caché lo deja sin permiso en Expo Go).
    const picked = await File.pickFileAsync({
      initialUri: SAVES_TO_DOWNLOADS ? DOWNLOADS_URI : ((await savedFolder(db)) ?? DOCUMENTS_URI),
      mimeTypes: '*/*',
    });
    if (picked.canceled) return null;
    return readOrExplain(picked.result);
  }
  const result = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === 'web' ? [JSON_MIME, '.json'] : '*/*',
    copyToCacheDirectory: false,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (Platform.OS === 'web' && asset.file) return asset.file.text();
  return readOrExplain(new File(asset.uri));
}

async function readOrExplain(file: File): Promise<string> {
  try {
    return await file.text();
  } catch {
    throw new Error(texts().backup.cantRead);
  }
}
