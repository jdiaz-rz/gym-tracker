// Hoy con una rutina en modo ciclo: aviso del día que quedó pendiente (con "Saltarlo"), el salto de hoy para
// deshacerlo y el descanso con "Entrenar igual".
import { useSQLiteContext } from 'expo-sqlite';

import { useT } from '@/i18n';
import { chooseCycleDay, cycleDays, skipCycleDay, undoCycleSkip } from '@/db/cycle';
import { type Week, dayAsPlanned } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { relativeDay } from '@/domain/week';
import { FocusPanelContext, space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { RestDay } from '@/ui/rest-day';
import { UndoLine } from '@/ui/undo-line';

type Props = { week: Week; routine: Routine; onChanged: () => void };

const nameIn = (routine: Routine, id: string) => routine.days.find((d) => d.id === id)?.name ?? '';

/** Aviso arriba de Hoy: el día pendiente desde antes, o el que se saltó hoy. */
export function CycleNotice({ week, routine, onChanged }: Props) {
  const c = useTheme();
  const t = useT();
  const y = t.routines.cycle;
  const db = useSQLiteContext();
  const cycle = week.cycle;
  if (!cycle) return null;
  if (cycle.skippedToday) {
    return (
      <UndoLine
        style={{ marginTop: space.md }}
        text={y.skipped(nameIn(routine, cycle.skippedToday))}
        onUndo={async () => {
          await undoCycleSkip(db, week.today);
          onChanged();
        }}
      />
    );
  }
  const now = cycle.now;
  if (now.kind !== 'dia' || !now.dueSince || week.hasSetsToday || week.todayDay?.id !== now.dayId) return null;
  return (
    <Card style={{ marginTop: space.md, padding: space.lg }}>
      <Txt variant="subheading" style={{ color: c.warning }}>
        {y.dueSince(relativeDay(now.dueSince, week.today, t))}
      </Txt>
      <Txt variant="small" muted style={{ marginTop: space.xs, marginBottom: 14 }}>
        {y.dueText(nameIn(routine, now.dayId))}
      </Txt>
      <FocusPanelContext value>
        <Button
          title={y.skipDay(nameIn(routine, now.dayId))}
          icon="skip"
          kind="secondary"
          onPress={async () => {
            await skipCycleDay(db, week.today, now.dayId);
            onChanged();
          }}
        />
      </FocusPanelContext>
    </Card>
  );
}

/** Hoy toca descanso dentro del ciclo. */
export function CycleRest({ week, routine, onChanged }: Props) {
  const t = useT();
  const y = t.routines.cycle;
  const db = useSQLiteContext();
  const now = week.cycle?.now;
  if (now?.kind !== 'descanso') return null;
  const planned = routine.days.find((d) => d.id === now.nextDayId);
  const next = planned ? dayAsPlanned(week, planned) : null;
  const days = cycleDays(routine);
  return (
    <RestDay
      when={y.after}
      next={next}
      place={y.dayOf(days.findIndex((d) => d.id === now.nextDayId) + 1, days.length)}
      train={
        week.hasSetsToday || !next
          ? undefined
          : {
              title: y.trainAnyway(next.name),
              onPress: async () => {
                await chooseCycleDay(db, week.today, now.nextDayId);
                onChanged();
              },
            }
      }
    />
  );
}
