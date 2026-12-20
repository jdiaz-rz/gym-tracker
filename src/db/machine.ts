// Foto de la máquina y nota de ajustes de cada variante. La foto se guarda achicada en la base (base64 JPEG),
// así funciona igual en el celular y en el navegador y viaja sola en la copia de seguridad.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type MachineSetting, parseSettings, serializeSettings } from '@/domain/machine';

export type MachineInfo = {
  /** Foto lista para mostrar (data URI), o null. */
  photo: string | null;
  note: string;
  settings: MachineSetting[];
};

export async function getMachineInfo(db: SQLiteDatabase, variantId: string): Promise<MachineInfo> {
  const row = await db.getFirstAsync<{ note: string | null; levels: string | null; data: string | null }>(
    `SELECT v.setup_note AS note, v.setup_levels AS levels, p.data AS data
     FROM variant v LEFT JOIN variant_photo p ON p.variant_id = v.id
     WHERE v.id = ?`,
    variantId,
  );
  return {
    photo: row?.data ? `data:image/jpeg;base64,${row.data}` : null,
    note: row?.note ?? '',
    settings: parseSettings(row?.levels ?? null),
  };
}

export async function setMachineSettings(db: SQLiteDatabase, variantId: string, list: MachineSetting[]) {
  await db.runAsync(`UPDATE variant SET setup_levels = ? WHERE id = ?`, serializeSettings(list), variantId);
}

export async function setMachineNote(db: SQLiteDatabase, variantId: string, note: string): Promise<void> {
  const clean = note.trim();
  await db.runAsync(`UPDATE variant SET setup_note = ? WHERE id = ?`, clean || null, variantId);
}

/** Guarda la foto (base64 JPEG sin el prefijo data:) o la quita con null. */
export async function setMachinePhoto(
  db: SQLiteDatabase,
  variantId: string,
  base64: string | null,
  nowIso: string,
): Promise<void> {
  if (base64 === null) {
    await db.runAsync(`DELETE FROM variant_photo WHERE variant_id = ?`, variantId);
    return;
  }
  await db.runAsync(
    `INSERT INTO variant_photo (variant_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(variant_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    variantId,
    base64,
    nowIso,
  );
}
