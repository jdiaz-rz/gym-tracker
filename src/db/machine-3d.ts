// Ajustes del 3D y su seguro: si el 3D llega a cerrar la app, al volver a abrirla queda apagado solo.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, setSetting } from './settings';

/** Mostrarlo sin tocar nada, en la ficha y en la hoja de hoy. */
export const OPEN_3D_KEY = 'machine_3d_open';
export const SHEET_3D_KEY = 'machine_3d_sheet';
/** El cuerpo de Progreso. */
export const BODY_3D_KEY = 'body_3d';
/** Vale '1' solo mientras el 3D se está cargando: si la app abre y sigue en '1', se cerró en ese momento. */
const LOADING_3D_KEY = 'machine_3d_loading';

export async function markLoading3D(db: SQLiteDatabase, loading: boolean): Promise<void> {
  await setSetting(db, LOADING_3D_KEY, loading ? '1' : '0');
}

/** Dice si la última vez la app se cerró cargando el 3D; en ese caso lo deja apagado en todas partes. */
export async function recoverFrom3D(db: SQLiteDatabase): Promise<boolean> {
  if ((await getSetting(db, LOADING_3D_KEY)) !== '1') return false;
  await setSetting(db, OPEN_3D_KEY, '0');
  await setSetting(db, SHEET_3D_KEY, '0');
  await setSetting(db, BODY_3D_KEY, '0');
  await markLoading3D(db, false);
  return true;
}
