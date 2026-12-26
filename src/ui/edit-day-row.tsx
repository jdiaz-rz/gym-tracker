// Un día en Editar rutina: tocarlo lo abre para editarlo, y los tres puntos muestran qué más se puede hacer con él.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Muscle } from '@/domain/anatomy';
import type { RoutineDay } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { daySummary } from '@/ui/day-plan';
import { DragHandle, useHeld, useHold } from '@/ui/drag-list';
import { FocusBox, FocusPanel, useRowColors } from '@/ui/focus';
import { Icon } from '@/ui/icon';
import { IconButton, Txt } from '@/ui/primitives';

export function EditDayRow({
  label,
  day,
  note,
  lit,
  line,
  open,
  dim,
  done,
  onEdit,
  onToggle,
  children,
}: {
  label: string;
  day: RoutineDay;
  /** Algo más que decir del día, como su descanso en un ciclo. */
  note?: string | null;
  lit: Set<Muscle>;
  /** Con la raya que lo separa del de arriba. */
  line: boolean;
  open: boolean;
  /** Hay otro abierto. */
  dim: boolean;
  /** Lo que acaba de pasar con este día, como quedar guardado aparte. */
  done?: string | null;
  onEdit: () => void;
  onToggle: () => void;
  /** Lo que sale al abrir las opciones. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.edit;
  const empty = day.exercises.length === 0;
  const row = useRowColors(open, dim);
  const hold = useHold();
  const held = useHeld();
  return (
    <FocusBox on={open}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 88,
          paddingLeft: 10,
          borderTopWidth: line ? 1 : 0,
          borderTopColor: c.border,
        }}>
        <View style={{ flex: 1 }}>
          <DragHandle>
            <Pressable
              accessibilityRole="button"
              onPress={onEdit}
              {...hold}
              style={({ pressed }) => ({
                paddingVertical: space.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                opacity: pressed && !held ? 0.6 : 1,
              })}>
              <View style={{ flex: 1, gap: 1 }}>
                <Txt variant="small" style={{ color: row.soft }}>
                  {label}
                </Txt>
                <Txt variant="heading" style={{ fontSize: open ? 20 : 19, lineHeight: 25, color: row.title }}>
                  {day.name}
                </Txt>
                <Txt variant="small" style={{ color: empty ? c.warning : row.soft }}>
                  {empty ? k.emptyDay : daySummary(day, t)}
                </Txt>
                {note ? (
                  <Txt variant="small" style={{ color: row.soft }}>
                    {note}
                  </Txt>
                ) : null}
              </View>
              {empty ? null : <BodyPair lit={lit} tone={open ? 'onRed' : 'normal'} />}
            </Pressable>
          </DragHandle>
        </View>
        <View style={{ paddingHorizontal: 2 }}>
          <IconButton icon="more" label={k.options(day.name)} onPress={onToggle} color={row.icon} />
        </View>
      </View>
      {open ? <FocusPanel gap={space.sm}>{children}</FocusPanel> : null}
      {done ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: 10,
            paddingBottom: 14,
          }}>
          <Icon name="check" size={20} />
          <Txt variant="small">{done}</Txt>
        </View>
      ) : null}
    </FocusBox>
  );
}
