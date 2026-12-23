// Un día en Editar rutina: tocarlo lo abre para editarlo, y los tres puntos muestran qué más se puede hacer con él.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Muscle } from '@/domain/anatomy';
import type { RoutineDay } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { daySummary } from '@/ui/day-plan';
import { IconButton, Txt } from '@/ui/primitives';

export function EditDayRow({
  label,
  day,
  note,
  lit,
  first,
  open,
  onEdit,
  onToggle,
  children,
}: {
  label: string;
  day: RoutineDay;
  /** Algo más que decir del día, como su descanso en un ciclo. */
  note?: string | null;
  lit: Set<Muscle>;
  first: boolean;
  open: boolean;
  onEdit: () => void;
  onToggle: () => void;
  /** Lo que sale al abrir las opciones. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.edit;
  const empty = day.exercises.length === 0;
  return (
    <View style={{ marginLeft: space.lg, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 88 }}>
        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          style={({ pressed }) => ({
            flex: 1,
            paddingVertical: space.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: pressed ? 0.6 : 1,
          })}>
          <View style={{ flex: 1, gap: 1 }}>
            <Txt variant="small" muted>
              {label}
            </Txt>
            <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
              {day.name}
            </Txt>
            <Txt variant="small" style={{ color: empty ? c.warning : c.textMuted }}>
              {empty ? k.emptyDay : daySummary(day, t)}
            </Txt>
            {note ? (
              <Txt variant="small" muted>
                {note}
              </Txt>
            ) : null}
          </View>
          {empty ? null : <BodyPair lit={lit} />}
        </Pressable>
        <View style={{ paddingHorizontal: space.xs }}>
          <IconButton icon="more" label={k.options(day.name)} onPress={onToggle} />
        </View>
      </View>
      {open ? <View style={{ paddingRight: space.lg, paddingBottom: 14, gap: space.sm }}>{children}</View> : null}
    </View>
  );
}
