// Preferencia en dominadas y fondos: ver las cifras contando el cuerpo (por defecto) o solo el lastre.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getSetting, setSetting } from '@/db/settings';
import { loadText } from '@/domain/logging';
import type { BodyScope } from '@/domain/records';
import type { WeightUnit } from '@/domain/units';
import type { Dict } from '@/i18n/es';

const KEY = 'body_scope';

/** Un peso que ya incluye el cuerpo, según se quiera ver. Con `bodyKg` null es una carga normal. */
export function scopedText(
  totalKg: number,
  bodyKg: number | null,
  scope: BodyScope,
  unit: WeightUnit,
  t: Dict,
): string {
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  if (bodyKg === null) return w(totalKg);
  return scope === 'lastre' ? t.added.onlyAdded(w(totalKg - bodyKg)) : t.added.withBody(w(totalKg));
}

export function useBodyScope(): [BodyScope, (scope: BodyScope) => void] {
  const db = useSQLiteContext();
  const [scope, setScope] = useState<BodyScope>('total');
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getSetting(db, KEY).then((v) => alive && setScope(v === 'lastre' ? 'lastre' : 'total'));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return [
    scope,
    (next) => {
      setScope(next);
      setSetting(db, KEY, next);
    },
  ];
}
