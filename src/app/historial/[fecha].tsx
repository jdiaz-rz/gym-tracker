// Lo que hiciste un día, solo para mirar: ejercicios con su variante, series y récords.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type DayHistory, loadDayHistory } from '@/db/calendar';
import { saveExerciseNote } from '@/db/notes';
import { dropsText } from '@/domain/drops';
import { capitalize, summarizeSets } from '@/domain/logging';
import { contentWidth, space, useTheme } from '@/theme';
import { TitleWithBody, useMuscleOf } from '@/ui/body-mini';
import { GymCalories } from '@/ui/calories';
import { DayNote, NoteField } from '@/ui/note';
import { Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ExercisePicture, usePictures } from '@/ui/exercise-picture';
import { Icon } from '@/ui/icon';
import { GymWatch } from '@/ui/watch-gym';
import { useFail } from '@/ui/use-fail';

function longDate(date: string, locale: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const text = new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return capitalize(text);
}

export default function DayHistoryScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.progress.day;
  const db = useSQLiteContext();
  const { fecha } = useLocalSearchParams<{ fecha: string }>();
  const muscleOf = useMuscleOf();
  const pictures = usePictures();
  const [day, setDay] = useState<DayHistory | null>(null);

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadDayHistory(db, fecha)
        .then((d) => alive && setDay(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, fecha, fail]),
  );

  const writeNote = (variantId: string, note: string) => {
    setDay((d) => d && { ...d, exercises: d.exercises.map((e) => (e.variantId === variantId ? { ...e, note } : e)) });
    saveExerciseNote(db, variantId, fecha, note);
  };

  // Uno con solo calentamiento se ve, pero no cuenta como hecho.
  const n = day?.exercises.filter((e) => e.sets.length > 0).length ?? 0;
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.sm, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: day?.dayName ?? k.workout }} />
      <TitleWithBody
        title={day?.dayName ?? k.workout}
        text={longDate(fecha, t.common.locale)}
        strong
        more={day ? `${t.common.exercises(n)}, ${t.common.sets(day.totalSets)}` : undefined}
        lit={new Set(day?.exercises.flatMap((e) => muscleOf?.get(e.exerciseId) ?? []))}
        style={{ marginBottom: space.md }}
      />
      <GymCalories ruled date={fecha} style={{ marginBottom: space.md }} />
      <GymWatch date={fecha} style={{ marginBottom: space.md }} />
      <DayNote written date={fecha} style={{ marginBottom: space.sm }} />
      {day?.exercises.length === 0 ? <Txt muted>{k.noSets}</Txt> : null}
      {day?.exercises.map((e, i) => {
        const text = (s: { weightKg: number; reps: number }) => {
          const whole = summarizeSets([s], e.unit, t, e.timed);
          // En kilos la unidad sobra; en libras o placas sí hay que decirla.
          return whole.replace(' kg ×', ' ×');
        };
        return (
          <Card key={i} style={{ paddingVertical: 14, paddingHorizontal: space.lg, gap: 10 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/ejercicio/[id]',
                  params: { id: e.exerciseId, variante: e.variantId, pagina: 'progreso' },
                })
              }
              style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <ExercisePicture of={pictures?.get(e.exerciseId)} size={52} />
                <View style={{ flex: 1 }}>
                  <Txt variant="subheading">{e.exerciseName}</Txt>
                  <Txt variant="small" muted>
                    {e.variantName}
                  </Txt>
                </View>
                {e.record ? (
                  <Icon name="cup" size={26} color={c.warning} accessibilityLabel={t.progress.exercise.record} />
                ) : null}
              </View>
              <SetBoxes
                sets={[
                  ...e.warmups.map((s) => ({ id: s.id, text: text(s), note: k.warmup, quiet: true })),
                  ...e.sets.map((s, si) => ({
                    id: s.id,
                    text: text(s),
                    note: s.rir === null ? k.set(si + 1) : k.inReserve(s.rir),
                    quiet: false,
                  })),
                ]}
              />
              {e.sets.map((s, si) =>
                s.drops ? (
                  <Txt key={s.id} variant="small" muted>
                    {k.set(si + 1)}. {t.drops.then(dropsText(s.drops, e.unit, t))}
                  </Txt>
                ) : null,
              )}
            </Pressable>
            <NoteField
              written
              inset
              text={e.note}
              label={t.notes.ofDate}
              example={t.notes.example}
              onChange={(note) => writeNote(e.variantId, note)}
            />
          </Card>
        );
      })}
      {day?.exercises.some((e) => e.warmups.length > 0) ? (
        <Txt variant="small" muted>
          {k.warmupNote}
        </Txt>
      ) : null}
      {day?.exercises.some((e) => e.record) ? (
        <Txt variant="small" muted>
          {k.trophy}
        </Txt>
      ) : null}
      {n ? (
        <Wide style={{ marginTop: space.md }}>
          <Button
            title={t.gymImage.create}
            icon="gallery"
            kind="secondary"
            onPress={() => router.push({ pathname: '/imagen-gym/[cual]', params: { cual: fecha } })}
          />
        </Wide>
      ) : null}
    </ScrollView>
  );
}

type Box = { id: string; text: string; note: string; /** No cuenta. */ quiet: boolean };

/** Las series en cuadros: de a cuatro por fila si caben («80 × 6»), y si no, de a tres o de a dos. */
function SetBoxes({ sets }: { sets: Box[] }) {
  const c = useTheme();
  const longest = Math.max(...sets.map((s) => s.text.length));
  const columns = longest <= 7 ? 4 : longest <= 11 ? 3 : 2;
  const rows = Array.from({ length: Math.ceil(sets.length / columns) }, (_, i) =>
    sets.slice(i * columns, (i + 1) * columns),
  );
  return (
    <View style={{ gap: 6 }}>
      {rows.map((row) => (
        <View key={row[0].id} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((s) => (
            <View
              key={s.id}
              style={{
                flex: 1,
                paddingVertical: 9,
                paddingHorizontal: columns === 4 ? 4 : 10,
                borderRadius: 12,
                alignItems: 'center',
                backgroundColor: c.panel,
              }}>
              <Txt
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.1}
                style={{ fontWeight: '600', color: s.quiet ? c.textMuted : c.text }}>
                {s.text}
              </Txt>
              <Txt
                muted
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.1}
                style={{ fontSize: 13, lineHeight: 18 }}>
                {s.note}
              </Txt>
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={i} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}
