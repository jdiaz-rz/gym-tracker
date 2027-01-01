// Después de importar una copia o de deshacerla: el descanso y las pantallas vuelven a leer los datos.
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { getProfile } from '@/db/profile';
import { setFigure } from '@/ui/current-figure';
import { checkConsent } from '@/ui/privacy-gate';

export async function afterReplace(db: SQLiteDatabase, refreshRest: () => void): Promise<void> {
  refreshRest();
  setFigure((await getProfile(db)).sex);
  await checkConsent(db);
  if (Platform.OS === 'web') setTimeout(() => window.location.reload(), 1500);
}
