// "Moviste en total": tu peso corporal más el lastre, en dominadas y fondos con el propio peso.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useT } from '@/i18n';
import { getProfile } from '@/db/profile';
import type { Variant } from '@/domain/catalog';
import { type LoggedSet, loadText } from '@/domain/logging';
import { totalMovedKg } from '@/domain/profile';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

/** Usa la serie de hoy con más lastre en esta variante; sin series o sin peso en el perfil no muestra nada. */
export function BodyTotal({
  exerciseId,
  variant,
  today,
}: {
  exerciseId: string;
  variant: Variant;
  today: LoggedSet[];
}) {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const [bodyKg, setBodyKg] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getProfile(db).then((p) => alive && setBodyKg(p.weight?.kg ?? null));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  const mine = today.filter((s) => s.variantId === variant.id);
  if (!mine.length) return null;
  const added = Math.max(...mine.map((s) => s.weightKg));
  const total = totalMovedKg(exerciseId, variant.equipment, added, bodyKg);
  if (total === null || bodyKg === null) return null;
  const n = (kg: number) => loadText(kg, variant.unit, t);
  return (
    <Txt variant="small" style={{ color: c.textMuted, marginTop: space.sm }}>
      {added > 0
        ? t.profile.moved(`${n(total)} ${variant.unit}`, n(bodyKg), n(added))
        : t.profile.movedBody(`${n(total)} ${variant.unit}`)}
    </Txt>
  );
}
