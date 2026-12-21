// Hoy con una rutina en modo ciclo: aviso del día que quedó pendiente (con "Saltarlo"), el salto de hoy para
// deshacerlo, el descanso con "Entrenar igual" y el panel para elegir otro día.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { chooseCycleDay, cycleDays, skipCycleDay, undoCycleSkip } from '@/db/cycle';
import type { Week } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { relativeDay } from '@/domain/week';
import { space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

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
      <View style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="small" muted style={{ flexShrink: 1 }}>
          {y.skipped(nameIn(routine, cycle.skippedToday))}
        </Txt>
        <SmallButton
          title={t.today.screen.undo}
          onPress={async () => {
            await undoCycleSkip(db, week.today);
            onChanged();
          }}
        />
      </View>
    );
  }
  const now = cycle.now;
  if (now.kind !== 'dia' || !now.dueSince || week.hasSetsToday || week.todayDay?.id !== now.dayId) return null;
  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <Txt style={{ color: c.warning, fontWeight: '700' }}>{y.dueSince(relativeDay(now.dueSince, week.today, t))}</Txt>
      <Button
        title={y.skipIt}
        kind="secondary"
        onPress={async () => {
          await skipCycleDay(db, week.today, now.dayId);
          onChanged();
        }}
      />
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
  const next = nameIn(routine, now.nextDayId);
  return (
    <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
      <Txt variant="heading">{y.restTitle}</Txt>
      <Txt muted>
        {now.of > 1 ? `${y.restCount(now.n, now.of)} · ` : ''}
        {y.next(next)}
      </Txt>
      <Button
        kind="secondary"
        title={y.seeDay(next)}
        onPress={() => router.push({ pathname: '/dia/[id]', params: { id: now.nextDayId } })}
      />
      {week.hasSetsToday ? null : (
        <Button
          kind="secondary"
          title={y.trainAnyway(next)}
          onPress={async () => {
            await chooseCycleDay(db, week.today, now.nextDayId);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}

/** Elegir otro día del ciclo para hoy, saltar el de hoy o hacer un día guardado. */
export function CycleChange({ week, routine, onChanged, onClose }: Props & { onClose: () => void }) {
  const c = useTheme();
  const t = useT();
  const y = t.routines.cycle;
  const db = useSQLiteContext();
  const current = week.todayDay?.id;
  const done = async (fn: () => Promise<void>) => {
    await fn();
    onClose();
    onChanged();
  };
  return (
    <Card style={{ marginTop: space.md, padding: space.lg, gap: space.sm }}>
      <Txt style={{ fontWeight: '700' }}>{y.changeTitle}</Txt>
      <Txt variant="small" style={{ color: c.textFaint }}>
        {y.changeNote}
      </Txt>
      {/* Con número: en un ciclo puede haber dos días con el mismo nombre. */}
      {cycleDays(routine)
        .map((d, i) => ({ ...d, n: i + 1 }))
        .filter((d) => d.id !== current)
        .map((d) => (
          <Button
            key={d.id}
            kind="secondary"
            title={`${d.n}. ${nameIn(routine, d.id)}`}
            onPress={() => done(() => chooseCycleDay(db, week.today, d.id))}
          />
        ))}
      <Button
        kind="secondary"
        title={y.savedDay}
        onPress={() => {
          onClose();
          router.push({ pathname: '/usar-dia-guardado', params: { fecha: week.today } });
        }}
      />
      {current && week.cycle?.now.kind === 'dia' && week.cycle.now.dayId === current ? (
        <Button
          kind="secondary"
          title={y.skipToday}
          onPress={() => done(() => skipCycleDay(db, week.today, current))}
        />
      ) : null}
      <View style={{ flexDirection: 'row' }}>
        <SmallButton title={t.common.cancel} onPress={onClose} />
      </View>
    </Card>
  );
}
