import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import type { Zone } from '@/domain/anatomy';
import { readMonth } from '@/domain/calendar';
import { groupByZone } from '@/domain/catalog';
import { contentWidth, space, useTheme } from '@/theme';
import { BodySection } from '@/ui/body-3d';
import { BodyPair } from '@/ui/body-mini';
import { BodyWeightChart } from '@/ui/body-weight-chart';
import { MonthCalendar } from '@/ui/calendar';
import { GoalBar, drawingOf } from '@/ui/goal-bar';
import { usePlates } from '@/ui/plates';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { bestText } from '@/ui/record-text';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { Icon } from '@/ui/icon';
import { ZonePicker } from '@/ui/zone-picker';

// Pantalla "Progreso": el cuerpo en 3D arriba, calendario de entrenamientos, metas y récords por zona; cada ejercicio abre su gráfica e historial.
export default function ProgressScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const t = useT();
  const k = t.progress.screen;
  const [data, setData] = useState<{ goals: GoalView[]; records: ExerciseRecord[] } | null>(null);
  const today = useToday();
  const [setup] = usePlates();
  // Al tocar un mes en la vista del año, el calendario abre ese mes (AAAA-MM).
  const { mes } = useLocalSearchParams<{ mes?: string }>();
  const initial = readMonth(mes) ?? undefined;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listGoals(db), listRecords(db)]).then(([goals, records]) => alive && setData({ goals, records }));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar />
      <ScreenTitle style={{ marginTop: space.lg }}>{k.title}</ScreenTitle>

      <SectionLabel>{t.body3d.title}</SectionLabel>
      <BodySection records={data?.records ?? []} goals={data?.goals ?? []} today={today} />

      <SectionLabel>{k.calendar}</SectionLabel>
      <MonthCalendar key={mes ?? 'hoy'} initial={initial} />

      {!data ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.goals}</SectionLabel>
          {data.goals.map((g, i) => (
            <GoalBar
              key={g.goal.id}
              first={i === 0}
              view={g}
              today={today}
              setup={setup}
              onPress={() => router.push({ pathname: '/meta', params: { id: g.goal.id } })}
            />
          ))}
          {data.goals.some((g) => g.goal.deadline && g.currentKg < g.goal.targetKg && !drawingOf(g, setup)) ? (
            <Txt variant="small" muted>
              {k.paceMark}
            </Txt>
          ) : null}
          {data.goals.length === 0 ? <Txt muted>{k.noGoals}</Txt> : null}
          {data.goals.length ? (
            <View style={{ marginTop: space.xs }}>
              <Button kind="secondary" icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
            </View>
          ) : (
            <Wide style={{ marginTop: 14 }}>
              <Button icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
            </Wide>
          )}

          <BodyWeightChart />

          <SectionLabel>{k.records}</SectionLabel>
          <Records records={data.records} />
        </>
      )}
    </ScrollView>
  );
}

/** Los de una zona a la vez; empieza por la primera que tenga. */
function Records({ records }: { records: ExerciseRecord[] }) {
  const t = useT();
  const k = t.progress.screen;
  const [zone, setZone] = useState<Zone | null>(null);
  const groups = groupByZone(records.map((r) => ({ ...r, ...r.exercise })));
  if (!groups.length) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <BodyPair lit={new Set()} width={26} />
        <Txt muted style={{ flex: 1 }}>
          {k.noRecords}
        </Txt>
      </View>
    );
  }
  const shown = zone ?? groups[0].zone;
  const items = groups.find((g) => g.zone === shown)?.items ?? [];
  return (
    <>
      <Txt variant="small" muted style={{ marginTop: -space.sm, marginBottom: space.md }}>
        {k.recordsNote}
      </Txt>
      <View style={{ marginHorizontal: space.xs - space.xl, marginBottom: 6 }}>
        <ZonePicker noAll value={shown} onChange={setZone} />
      </View>
      {items.map((r) => (
        <RecordRow key={r.exercise.id} record={r} />
      ))}
      {items.length ? null : (
        <Txt muted style={{ marginTop: space.lg }}>
          {k.noZoneRecords}
        </Txt>
      )}
    </>
  );
}

function RecordRow({ record: r }: { record: ExerciseRecord }) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.screen;
  const best = bestText(r, t);
  const sessions = k.sessions(r.sessions);
  const others = r.otherVariants > 0 ? k.otherVariants(r.otherVariants) : '';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/ejercicio/[id]',
          params: { id: r.exercise.id, variante: r.variant.id, pagina: 'progreso' },
        })
      }
      style={({ pressed }) => ({
        minHeight: 72,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{r.exercise.name}</Txt>
        <Txt variant="small" muted>
          {r.variant.name}, {sessions}
          {others}
        </Txt>
      </View>
      <Txt variant="heading" style={{ fontSize: 17, letterSpacing: 0 }}>
        {best}
      </Txt>
      <Icon name="forward" size={20} color="#8F8F8F" />
    </Pressable>
  );
}
