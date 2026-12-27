// Ir a las pantallas de un deporte; la app recuerda el último.
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';

import { saveSport } from '@/db/outings';
import type { SportId } from '@/domain/sports';
import { setSport } from '@/ui/current-sport';

export function openSport(db: SQLiteDatabase, sport: SportId): void {
  setSport(sport);
  saveSport(db, sport);
  router.replace(sport === 'gym' ? '/' : '/registrar');
}
