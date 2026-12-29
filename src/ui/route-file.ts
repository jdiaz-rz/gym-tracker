// El archivo GPX: el que se elige en el celular o el que otra app comparte con Fortka.
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { clearSharedPayloads, getResolvedSharedPayloadsAsync } from 'expo-sharing';
import { Platform } from 'react-native';

import { type FileRoute, type GpxProblem, readGpx } from '@/domain/gpx';
import { DOWNLOADS_URI } from '@/ui/backup-files';

export type FileProblem = GpxProblem | 'grande' | 'leer';
export type FileRead = { ok: true; route: FileRoute } | { ok: false; problem: FileProblem };

/** Un día entero con un punto por segundo ocupa menos. */
const MAX_BYTES = 25 * 1024 * 1024;

async function read(file: { size: number | null; text: () => Promise<string> }): Promise<FileRead> {
  try {
    if ((file.size ?? 0) > MAX_BYTES) return { ok: false, problem: 'grande' };
    return readGpx(await file.text());
  } catch {
    return { ok: false, problem: 'leer' };
  }
}

/** Abre el selector del celular. Null si se canceló. */
export async function pickRoute(): Promise<FileRead | null> {
  if (Platform.OS === 'android') {
    // Cada app guarda el GPX con un tipo distinto: se dejan ver todos y se revisa al leerlo.
    const picked = await File.pickFileAsync({ initialUri: DOWNLOADS_URI, mimeTypes: '*/*' });
    return picked.canceled ? null : read(picked.result);
  }
  const result = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === 'web' ? ['.gpx', 'application/gpx+xml'] : '*/*',
    copyToCacheDirectory: false,
  });
  if (result.canceled) return null;
  const { file, uri } = result.assets[0];
  return read(file ?? new File(uri));
}

/** El que otra app acaba de compartir, o null si no hay. La copia que queda en los temporales se borra: dice por dónde se anduvo. */
export async function takeSharedRoute(): Promise<FileRead | null> {
  if (Platform.OS !== 'android') return null;
  try {
    const shared = (await getResolvedSharedPayloadsAsync()).find((p) => p.contentUri);
    return shared?.contentUri ? await read(new File(shared.contentUri)) : null;
  } catch {
    return { ok: false, problem: 'leer' };
  } finally {
    clearSharedPayloads();
  }
}
