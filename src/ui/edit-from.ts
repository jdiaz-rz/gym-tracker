// Sostener un ejercicio en la lista de un día entra a editar: con él abierto o, si se llevó a otro lado, ya en su puesto.
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';

import { saveItems } from '@/db/today';
import type { Week } from '@/db/week';
import { type RoutineDay, toBlocks } from '@/domain/routine';
import { placeBlock } from '@/domain/today';

const firstOf = (day: RoutineDay, block: number) => toBlocks(day.exercises)[block].items[0].id;

/** En la lista de hoy el puesto nuevo queda guardado de una vez, solo para hoy. */
export async function editTodayFrom(db: SQLiteDatabase, week: Week, from: number, to: number): Promise<void> {
  const day = week.todayDay;
  if (!day) return;
  const moved = from !== to;
  if (moved) await saveItems(db, week.today, day.id, placeBlock(week.todayItems, day.exercises, from, to));
  router.push({ pathname: '/editar-hoy', params: moved ? { movido: '1' } : { abierto: firstOf(day, from) } });
}

/** En un día de la rutina el puesto nuevo queda sin guardar, como todo en esa pantalla. */
export function editDayFrom(day: RoutineDay, from: number, to: number): void {
  const params = from === to ? { abierto: firstOf(day, from) } : { de: String(from), a: String(to) };
  router.push({ pathname: '/editar-dia/[id]', params: { id: day.id, ...params } });
}
