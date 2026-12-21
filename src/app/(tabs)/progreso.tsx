import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import { ZONE_LABEL } from '@/domain/anatomy';
import { groupByZone } from '@/domain/catalog';
import { loadText, localDate } from '@/domain/logging';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { MonthCalendar } from '@/ui/calendar';
import { GoalBar } from '@/ui/goal-bar';
import { AccentBar, Button, Card, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';

// Pantalla "Progreso": calendario de entrenamientos arriba, metas y récords por zona; cada ejercicio abre su gráfica e historial.
export default function ProgressScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{ goals: GoalView[]; records: ExerciseRecord[] } | null>(null);
  const today = localDate(new Date());
  // Al tocar un mes en la vista del año, el calendario abre ese mes (AAAA-MM).
  const { mes } = useLocalSearchParams<{ mes?: string }>();
  const initial =
    mes && /^\d{4}-\d{2}$/.test(mes) ? { year: Number(mes.slice(0, 4)), month: Number(mes.slice(5)) } : undefined;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listGoals(db), listRecords(db)]).then(([goals, records]) => alive && setData({ goals, records }));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  const groups = data ? groupByZone(data.records.map((r) => ({ ...r, ...r.exercise }))) : [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar />
      <Txt variant="title" style={{ marginTop: space.xs }}>
        Progreso
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

      <SectionLabel>Calendario</SectionLabel>
      <MonthCalendar key={mes ?? 'hoy'} initial={initial} />

      {!data ? (
        <Txt muted style={{ marginTop: space.xl }}>
          Cargando…
        </Txt>
      ) : (
        <>
          <SectionLabel>Metas</SectionLabel>
          <View style={{ gap: space.md }}>
            {data.goals.map((g) => (
              <GoalBar
                key={g.goal.id}
                view={g}
                today={today}
                onPress={() => router.push({ pathname: '/meta', params: { id: g.goal.id } })}
              />
            ))}
            {data.goals.some((g) => g.goal.deadline !== null && g.currentKg < g.goal.targetKg) ? (
              <Txt variant="small" style={{ color: c.textFaint }}>
                La rayita blanca marca dónde deberías ir hoy para llegar a tiempo.
              </Txt>
            ) : null}
            {data.goals.length === 0 ? (
              <Txt variant="small" muted>
                Ponte una meta, como levantar 100 kg en press banca antes de una fecha, y aquí verás cómo vas.
              </Txt>
            ) : null}
            <Button kind="secondary" title="+ Nueva meta" onPress={() => router.push('/meta')} />
          </View>

          <SectionLabel>Récords</SectionLabel>
          {groups.length === 0 ? (
            <Txt variant="small" muted>
              Cuando anotes series, aquí aparecerán tus récords por zona.
            </Txt>
          ) : (
            <Txt variant="small" style={{ color: c.textFaint, marginBottom: space.md }}>
              Lo más pesado que has levantado en cada ejercicio. Al abrirlo ves también tu fuerza estimada.
            </Txt>
          )}
          <View style={{ gap: space.lg }}>
            {groups.map((g) => (
              <View key={g.zone}>
                <Txt variant="label" muted style={{ marginBottom: space.sm }}>
                  {ZONE_LABEL[g.zone]}
                </Txt>
                <Card>
                  {g.items.map((r, i) => (
                    <RecordRow key={r.exercise.id} record={r} first={i === 0} />
                  ))}
                </Card>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function RecordRow({ record: r, first }: { record: ExerciseRecord; first: boolean }) {
  const c = useTheme();
  const unit = r.variant.unit;
  // Primero la carga más alta que ha levantado; la fuerza estimada se ve al abrir el ejercicio.
  const best = r.heaviestKg > 0 ? `${loadText(r.heaviestKg, unit)} ${unit}` : `${r.maxReps} reps`;
  const sessions = r.sessions === 1 ? '1 sesión' : `${r.sessions} sesiones`;
  const others = r.otherVariants > 0 ? ` · +${r.otherVariants} variante${r.otherVariants > 1 ? 's' : ''}` : '';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/progreso/[id]', params: { id: r.exercise.id, variante: r.variant.id } })}
      style={({ pressed }) => ({
        minHeight: touch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '700' }}>{r.exercise.name}</Txt>
        <Txt variant="small" muted>
          {r.variant.name} · {sessions}
          {others}
        </Txt>
      </View>
      <Txt style={{ fontWeight: '700' }}>{best}</Txt>
      <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
    </Pressable>
  );
}
