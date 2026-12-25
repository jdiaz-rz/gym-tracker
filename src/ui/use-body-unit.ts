// La unidad en que se pesa la persona: con la que arranca un ejercicio o una variante nueva.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getProfile } from '@/db/profile';
import type { WeightUnit } from '@/domain/units';

export function useBodyUnit(): WeightUnit {
  const db = useSQLiteContext();
  const [unit, setUnit] = useState<WeightUnit>('kg');
  useEffect(() => {
    let alive = true;
    getProfile(db).then((p) => alive && setUnit(p.unit));
    return () => {
      alive = false;
    };
  }, [db]);
  return unit;
}
