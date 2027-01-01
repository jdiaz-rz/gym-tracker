// Las fotos de las máquinas en la nube, aparte de la copia: cada una sube una sola vez, cerrada, y la copia solo lleva su
// nombre. Así la copia no crece con ellas ni se vuelven a mandar en cada entreno.
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';

import type { Backup, Row } from '@/domain/backup';
import { keySource, photoName, photoRef, photoSource } from '@/domain/cloud-copy';
import { seal, unseal } from '@/ui/backup-lock';
import { listCloudPhotos, readCloudPhoto, saveCloudPhoto } from '@/ui/cloud-server';

const digest = (text: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text);

const withPhotos = (backup: Backup, rows: Row[]): Backup => ({
  ...backup,
  tables: { ...backup.tables, variant_photo: rows },
});

/** Sube las que falten. Devuelve la copia con sus nombres en vez de las fotos, y cuáles usa. */
export async function sendPhotos(backup: Backup, code: string): Promise<{ light: Backup; photos: string[] }> {
  const rows = backup.tables.variant_photo ?? [];
  if (!rows.length) return { light: backup, photos: [] };
  const there = new Set(await listCloudPhotos());
  const key = await digest(keySource(code));
  const light: Row[] = [];
  const photos = new Set<string>();
  // De a una: si se corta, las que ya subieron no se repiten.
  for (const row of rows) {
    const data = String(row.data);
    const name = await digest(photoSource(code, data));
    if (!there.has(name) && !photos.has(name)) await saveCloudPhoto(name, await seal(data, key));
    photos.add(name);
    light.push({ ...row, data: photoRef(name) });
  }
  return { light: withPhotos(backup, light), photos: [...photos] };
}

/**
 * La copia con sus fotos de verdad. Sin internet falla, para volver a intentarlo; la que ya no esté o se haya dañado se
 * deja por fuera, y lo demás vuelve.
 */
export async function bringPhotos(backup: Backup, code: string | null): Promise<Backup> {
  const rows = backup.tables.variant_photo ?? [];
  if (!rows.some((row) => photoName(row.data))) return backup;
  const key = code && (await digest(keySource(code)));
  const full: Row[] = [];
  for (const row of rows) {
    const name = photoName(row.data);
    if (!name) full.push(row);
    else {
      const closed = key ? await readCloudPhoto(name) : null;
      const data = closed && (await unseal(closed, key!).catch(() => null));
      // El nombre sale de la foto: si no coincide, no es esa.
      if (data && (await digest(photoSource(code!, data))) === name) full.push({ ...row, data });
    }
  }
  return withPhotos(backup, full);
}
