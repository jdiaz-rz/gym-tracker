// Un día de una rutina que todavía no es de la persona: cuándo cae, cuánto trae y qué músculos trabaja.
import { View } from 'react-native';

import type { Weekday } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair, useMuscleOf } from '@/ui/body-mini';
import { Txt } from '@/ui/primitives';

export function DayRow({
  weekday,
  name,
  exercises,
  last,
  onRed,
}: {
  weekday: Weekday | null;
  name: string;
  exercises: { sets: number; exerciseId: string }[];
  last: boolean;
  /** Dentro del panel de la rutina abierta en Ejemplos: más alto. */
  onRed?: boolean;
}) {
  const c = useTheme();
  const t = useT();
  const muscleOf = useMuscleOf();
  const sets = exercises.reduce((n, e) => n + e.sets, 0);
  return (
    <View
      style={{
        minHeight: onRed ? 74 : 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: onRed ? c.tone('#333333') : c.border,
      }}>
      {weekday ? (
        <Txt variant="small" muted style={{ width: 36 }}>
          {t.common.weekdaysShort[weekday]}
        </Txt>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{name}</Txt>
        <Txt variant="small" muted>
          {t.common.exercises(exercises.length)}, {t.common.sets(sets)}
        </Txt>
      </View>
      <BodyPair
        width={onRed ? 21 : 20}
        gap={onRed ? undefined : space.xs}
        lit={new Set(exercises.flatMap((e) => muscleOf?.get(e.exerciseId) ?? []))}
      />
    </View>
  );
}
