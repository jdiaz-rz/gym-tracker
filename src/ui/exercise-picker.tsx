// Elegir un ejercicio del catálogo con buscador (para cambiar o agregar un ejercicio de hoy).
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { matchesSearch } from '@/domain/catalog';
import type { PairChoice } from '@/domain/day-draft';
import { space, useTheme } from '@/theme';
import { SearchField } from '@/ui/fields';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';

const MAX_SHOWN = 40;

export function ExercisePicker({
  title,
  pair,
  onPick,
  onCancel,
}: {
  title: string;
  /** Al buscar la pareja de una biserie: primero los del mismo día, y sin ofrecer el propio ejercicio. */
  pair?: { choices: PairChoice[]; self: string[]; onPick: (choice: PairChoice) => void };
  onPick: (e: { id: string; name: string }) => void;
  onCancel: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const [all, setAll] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    listExercises(db).then((list) => alive && setAll(list.sort((a, b) => a.name.localeCompare(b.name, 'es'))));
    return () => {
      alive = false;
    };
  }, [db]);

  const found = all.filter((e) => matchesSearch(e, query));
  const inDay = (pair?.choices ?? []).filter((p) => !query.trim() || found.some((e) => p.exerciseIds.includes(e.id)));
  const taken = pair ? [...pair.self, ...pair.choices.flatMap((p) => p.exerciseIds)] : [];
  const shown = found.filter((e) => !taken.includes(e.id)).slice(0, MAX_SHOWN);
  const row = (key: string, first: boolean, name: string, detail: string | null, onPress: () => void) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 62,
        marginHorizontal: space.lg,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt variant="subheading" style={{ flex: 1 }}>
        {name}
      </Txt>
      {detail ? (
        <Txt variant="small" muted>
          {detail}
        </Txt>
      ) : null}
    </Pressable>
  );
  return (
    <View style={{ gap: space.md }}>
      <ScreenTitle>{title}</ScreenTitle>
      <SearchField
        placeholder={t.week.picker.search}
        value={query}
        onChangeText={setQuery}
        autoFocus={!pair?.choices.length}
      />
      {pair && inDay.length ? (
        <>
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {t.week.picker.inDay}
          </Txt>
          <Card>{inDay.map((p, i) => row(p.id, i === 0, p.name, null, () => pair.onPick(p)))}</Card>
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {t.week.picker.others}
          </Txt>
        </>
      ) : null}
      <Card>
        {shown.map((e, i) =>
          row(e.id, i === 0, e.name, t.labels.muscles[e.primaryMuscle], () => onPick({ id: e.id, name: e.name })),
        )}
        {shown.length === 0 ? (
          <Txt muted style={{ padding: space.lg }}>
            {all.length === 0 ? t.today.screen.loading : t.week.picker.none}
          </Txt>
        ) : null}
      </Card>
      <Button kind="secondary" title={t.common.cancel} onPress={onCancel} />
    </View>
  );
}
