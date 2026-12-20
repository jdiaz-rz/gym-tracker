// Guardar y abrir el archivo de la copia. En Android se puede guardar en una carpeta del celular o compartir
// (Drive, WhatsApp…); en iPhone se comparte (incluye "Guardar en Archivos"); en el navegador se descarga.
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { exportData, markExported } from '@/db/backup';
import { backupFileName } from '@/domain/backup';
import { localDate } from '@/domain/logging';

/** 'device': elegir una carpeta del celular (solo Android). 'share': menú de compartir o descarga en web. */
export type ExportMode = 'share' | 'device';

export const CAN_SAVE_TO_DEVICE = Platform.OS === 'android';

const isCancel = (e: unknown) => e instanceof Error && /cancel/i.test(e.message);

/**
 * Arma la copia, la guarda o comparte y la anota como hecha. Devuelve el nombre del archivo,
 * o null si la persona canceló al elegir la carpeta.
 */
export async function exportBackup(db: SQLiteDatabase, mode: ExportMode = 'share'): Promise<string | null> {
  const now = new Date();
  const data = await exportData(db, now.toISOString());
  const name = backupFileName(localDate(now));
  const json = JSON.stringify(data);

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
    // La persona elige la carpeta (p. ej. Descargas) y el archivo se crea ahí.
    let dir: Directory;
    try {
      dir = await Directory.pickDirectoryAsync();
    } catch (e) {
      if (isCancel(e)) return null;
      throw e;
    }
    const file = dir.createFile(name, 'application/json');
    await file.write(json);
  } else {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    await file.write(json);
    if (!(await Sharing.isAvailableAsync())) throw new Error('Este celular no permite compartir archivos.');
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Guardar la copia' });
  }
  await markExported(db, now.toISOString());
  return name;
}

/** Abre el selector para elegir un archivo de copia y devuelve su texto, o null si se canceló. */
export async function pickBackupText(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // En Android los .json a veces no traen tipo: se acepta cualquiera y se valida el contenido.
    type: Platform.OS === 'web' ? ['application/json', '.json'] : '*/*',
    // Sin copiarlo: en Expo Go la copia queda en una carpeta que la app no tiene permiso de leer.
    // Se lee directo de donde está (Drive, Descargas…), que sí da permiso al elegirlo.
    copyToCacheDirectory: false,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (Platform.OS === 'web' && asset.file) return asset.file.text();
  try {
    return await new File(asset.uri).text();
  } catch {
    throw new Error('no se pudo leer el archivo. Guárdalo primero en el celular (Descargas) y elígelo desde ahí.');
  }
}
