// Guardar y abrir el archivo de la copia. En el celular se comparte (Drive, WhatsApp, Archivos…);
// en el navegador se descarga y se elige con el selector de archivos.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { exportData, markExported } from '@/db/backup';
import { backupFileName } from '@/domain/backup';
import { localDate } from '@/domain/logging';

/** Arma la copia, la guarda o comparte y la anota como hecha. Devuelve el nombre del archivo. */
export async function exportBackup(db: SQLiteDatabase): Promise<string> {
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
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (Platform.OS === 'web' && asset.file) return asset.file.text();
  return new File(asset.uri).text();
}
