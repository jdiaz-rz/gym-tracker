// Una rutina en Mis rutinas: cómo es su semana y lo que se puede hacer con ella. La activa muestra los músculos de cada día.
import { router } from 'expo-router';
import { View } from 'react-native';

import type { From, RoutineSummary } from '@/db/routines';
import { type Routine, WEEKDAYS } from '@/domain/routine';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { Button, Card, SmallButton, Txt } from '@/ui/primitives';

export type RoutinePanel = 'usar' | 'borrar' | null;

export function RoutineCard({
  routine: r,
  full,
  isPending,
  rotating,
  busy,
  panel,
  onPanel,
  onCopy,
  onUse,
  onDelete,
}: {
  routine: RoutineSummary;
  /** La rutina con sus ejercicios, si es la activa y ya cargó. */
  full: Routine | null;
  /** Empieza el próximo lunes. */
  isPending: boolean;
  /** Hay un turno de rutinas andando. */
  rotating: boolean;
  busy: boolean;
  panel: RoutinePanel;
  onPanel: (panel: RoutinePanel) => void;
  onCopy: () => void;
  onUse: (from: From) => void;
  onDelete: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.list;
  const days = WEEKDAYS.filter((w) => r.days.some((d) => d.weekday === w));
  const count = r.mode === 'ciclo' ? r.days.length : days.length;
  const detail = !count
    ? k.noDays
    : r.mode === 'ciclo'
      ? `${t.common.days(count)}, ${t.routines.cycle.inOrder.toLowerCase()}`
      : r.active
        ? t.common.days(count)
        : `${t.common.days(count)}: ${days.map((w) => t.common.weekdaysShort[w]).join(', ')}`;
  const spare = !r.active && !isPending;
  return (
    <Card style={{ padding: space.lg, paddingTop: space.lg + 4 }}>
      {spare ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
          <View
            style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: r.active ? c.accentBright : c.switchOff }}
          />
          <Txt variant="small">{r.active ? k.active : k.fromNextMonday}</Txt>
        </View>
      )}
      <Txt variant="heading" style={r.active ? { fontSize: 24, lineHeight: 29 } : null}>
        {r.name}
      </Txt>
      <Txt muted style={{ marginTop: 2 }}>
        {detail}
      </Txt>
      {full ? <WeekBodies routine={full} /> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: full ? 0 : space.lg }}>
        <Half>
          <Button
            title={k.edit}
            icon="edit"
            kind="filled"
            onPress={() => router.push({ pathname: '/editar-rutina/[id]', params: { id: r.id } })}
          />
        </Half>
        <Half>
          <Button title={k.copy} icon="copy" kind="filled" disabled={busy} onPress={onCopy} />
        </Half>
      </View>
      {spare && panel === null ? (
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          <Half>
            <Button title={k.use} icon="check" kind="filled" onPress={() => onPanel('usar')} />
          </Half>
          <Half>
            <Button title={k.delete} icon="trash" kind="filled" onPress={() => onPanel('borrar')} />
          </Half>
        </View>
      ) : null}
      {panel === 'usar' ? (
        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Txt style={{ fontWeight: '600' }}>{k.when}</Txt>
          <Txt variant="small" muted>
            {k.whenNote}
          </Txt>
          {rotating ? (
            <Txt variant="small" style={{ color: c.warning }}>
              {t.routines.rotation.stopsRotation}
            </Txt>
          ) : null}
          <Button title={k.nextMonday} disabled={busy} onPress={() => onUse('proximo_lunes')} />
          <Button title={k.fromToday} kind="secondary" disabled={busy} onPress={() => onUse('esta_semana')} />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => onPanel(null)} />
          </View>
        </View>
      ) : null}
      {panel === 'borrar' ? (
        <View style={{ gap: space.md, marginTop: space.lg }}>
          <Txt>{k.confirmDelete(r.name)}</Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <SmallButton title={k.yesDelete} accent disabled={busy} onPress={onDelete} />
            <SmallButton title={t.common.cancel} onPress={() => onPanel(null)} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const Half = ({ children }: { children: React.ReactNode }) => <View style={{ flex: 1 }}>{children}</View>;

/** Los siete días (o los días del ciclo) con el cuerpo de cada uno; los de descanso van apagados. */
function WeekBodies({ routine }: { routine: Routine }) {
  const c = useTheme();
  const t = useT();
  const muscleOf = useMuscleOf();
  if (!routine.days.length) return <View style={{ height: space.lg }} />;
  const cells =
    routine.mode === 'ciclo'
      ? routine.days.map((day, i) => ({ key: day.id, label: String(i + 1), day }))
      : WEEKDAYS.map((w) => ({
          key: String(w),
          label: t.common.weekdaysShort[w],
          day: routine.days.find((d) => d.weekday === w),
        }));
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xs, marginVertical: 20, marginHorizontal: -2 }}>
      {cells.map(({ key, label, day }) => (
        <View key={key} style={{ width: `${100 / 7}%`, paddingHorizontal: 2 }}>
          <View
            style={{
              paddingTop: 10,
              paddingBottom: space.md,
              borderRadius: radius.sm + 2,
              backgroundColor: day ? c.surfaceRaised : 'transparent',
              alignItems: 'center',
              gap: 10,
            }}>
            <Txt muted style={{ fontSize: 13, lineHeight: 17 }}>
              {label}
            </Txt>
            <BodyPair
              stacked
              lit={day ? musclesOf(day, muscleOf) : new Set()}
              tone={day?.exercises.length ? 'normal' : 'rest'}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
