// Guardar y abrir el archivo de la copia.
// - Android: guardar en una carpeta del celular (la primera vez se elige, abriendo en Descargas; después se guarda
//   ahí directo, como una descarga) o compartir (Drive, WhatsApp…). Importar abre el selector del sistema en
//   Descargas, con Drive y las demás ubicaciones en su menú.
// - iPhone: compartir (incluye "Guardar en Archivos"). Navegador: se descarga.
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { exportData, markExported } from '@/db/backup';
import { getSetting, setSetting } from '@/db/settings';
import { backupFileName } from '@/domain/backup';
import { localDate } from '@/domain/logging';

/** 'device': carpeta del celular (solo Android). 'share': menú de compartir, o descarga en el navegador. */
export type ExportMode = 'share' | 'device';

export const CAN_SAVE_TO_DEVICE = Platform.OS === 'android';

/** Carpeta Descargas del almacenamiento interno, para abrir ahí los selectores. */
const DOWNLOADS_URI = 'content://com.android.externalstorage.documents/document/primary%3ADownload';
const FOLDER_KEY = 'backup_folder';

const isCancel = (e: unknown) => e instanceof Error && /cancel/i.test(e.message);

/** Nombre legible de una carpeta elegida ("Descargas", "Documentos/Gym"). */
export function folderLabel(uri: string): string {
  const last = decodeURIComponent(uri).split(/[/:]/).filter(Boolean).at(-1) ?? '';
  return last === 'Download' ? 'Descargas' : last === 'Documents' ? 'Documentos' : last || 'la carpeta elegida';
}

/** La carpeta guardada, si todavía se puede usar. */
export async function savedFolder(db: SQLiteDatabase): Promise<string | null> {
  if (!CAN_SAVE_TO_DEVICE) return null;
  const uri = await getSetting(db, FOLDER_KEY);
  if (!uri) return null;
  try {
    return new Directory(uri).exists ? uri : null;
  } catch {
    return null;
  }
}

/** Pide elegir la carpeta (abre en Descargas) y la recuerda. null si se canceló. */
async function chooseFolder(db: SQLiteDatabase): Promise<Directory | null> {
  try {
    const dir = await Directory.pickDirectoryAsync(DOWNLOADS_URI);
    await setSetting(db, FOLDER_KEY, dir.uri);
    return dir;
  } catch (e) {
    if (isCancel(e)) return null;
    throw e;
  }
}

/**
 * Arma la copia, la guarda o comparte y la anota como hecha. Devuelve el nombre del archivo y, si se guardó en
 * el celular, la carpeta; o null si se canceló al elegir la carpeta. `newFolder` vuelve a pedir la carpeta.
 */
export async function exportBackup(
  db: SQLiteDatabase,
  mode: ExportMode = 'share',
  newFolder = false,
): Promise<{ name: string; folder?: string } | null> {
  const now = new Date();
  const data = await exportData(db, now.toISOString());
  const name = backupFileName(localDate(now));
  const json = JSON.stringify(data);
  let folder: string | undefined;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else if (mode === 'device' && CAN_SAVE_TO_DEVICE) {
    const saved = newFolder ? null : await savedFolder(db);
    const write = async (dir: Directory) => {
      const file = dir.createFile(name, 'application/json');
      await file.write(json);
      folder = folderLabel(dir.uri);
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
    if (!(await Sharing.isAvailableAsync())) throw new Error('Este celular no permite compartir archivos.');
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Guardar la copia' });
  }
  await markExported(db, now.toISOString());
  return { name, folder };
}

/** Abre el selector para elegir un archivo de copia y devuelve su texto, o null si se canceló. */
export async function pickBackupText(): Promise<string | null> {
  if (Platform.OS === 'android') {
    // Selector del sistema: abre en Descargas y desde su menú se puede ir a Drive u otras ubicaciones.
    // Se lee directo del archivo elegido (copiarlo a la caché lo deja sin permiso en Expo Go).
    const picked = await File.pickFileAsync({ initialUri: DOWNLOADS_URI, mimeTypes: '*/*' });
    if (picked.canceled) return null;
    return readOrExplain(picked.result);
  }
  const result = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === 'web' ? ['application/json', '.json'] : '*/*',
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
    throw new Error('no se pudo leer el archivo. Guárdalo primero en el celular (Descargas) y elígelo desde ahí.');
  }
}
