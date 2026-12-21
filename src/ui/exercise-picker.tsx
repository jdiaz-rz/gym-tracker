// Elegir un ejercicio del catálogo con buscador (para cambiar o agregar un ejercicio de hoy).
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { matchesSearch } from '@/domain/catalog';
import { space, touch, useTheme } from '@/theme';
import { Button, Card, Field, Txt } from '@/ui/primitives';

const MAX_SHOWN = 40;

export function ExercisePicker({
  title,
  onPick,
  onCancel,
}: {
  title: string;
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

  const shown = all.filter((e) => matchesSearch(e, query)).slice(0, MAX_SHOWN);
  return (
    <View style={{ gap: space.md }}>
      <Txt variant="heading">{title}</Txt>
      <Field placeholder={t.week.picker.search} value={query} onChangeText={setQuery} autoFocus />
      <Card>
        {shown.map((e, i) => (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            onPress={() => onPick({ id: e.id, name: e.name })}
            style={({ pressed }) => ({
              minHeight: touch + 4,
              paddingHorizontal: space.md,
              paddingVertical: space.sm,
              justifyContent: 'center',
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.border,
              opacity: pressed ? 0.6 : 1,
            })}>
            <Txt style={{ fontWeight: '700' }}>{e.name}</Txt>
            <Txt variant="small" muted>
              {t.labels.muscles[e.primaryMuscle]}
            </Txt>
          </Pressable>
        ))}
        {shown.length === 0 ? (
          <Txt muted style={{ padding: space.md }}>
            {all.length === 0 ? t.today.screen.loading : t.week.picker.none}
          </Txt>
        ) : null}
      </Card>
      <Button kind="secondary" title={t.common.cancel} onPress={onCancel} />
    </View>
  );
}
