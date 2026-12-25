import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { getExercise, getVariant } from '@/db/catalog';
import { type Drawing, findDrawings, listDrawings, setVariantDrawing } from '@/db/machine-3d';
import type { Exercise, Variant } from '@/domain/catalog';
import { drawingOf, machine3D } from '@/domain/machine-3d';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { PickRow } from '@/ui/exercise-picker';
import { SearchField } from '@/ui/fields';
import { Wide } from '@/ui/pieces';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';

type Data = { exercise: Exercise; variant: Variant; drawings: Drawing[] };

// Elegir el dibujo en 3D de otra máquina o ejercicio para una variante. Solo cambia el dibujo.
export default function DrawingScreen() {
  const { variante } = useLocalSearchParams<{ variante: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.machine3d.choice;
  const [data, setData] = useState<Data | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      const variant = await getVariant(db, variante);
      const found = variant && (await getExercise(db, variant.exerciseId));
      if (!variant || !found) return;
      const { exercise } = found;
      const near = { exerciseId: exercise.id, muscle: exercise.primaryMuscle, equipment: variant.equipment };
      const drawings = await listDrawings(db, near);
      if (alive) setData({ exercise, variant, drawings });
    })();
    return () => {
      alive = false;
    };
  }, [db, variante]);

  const pick = async (id: string | null) => {
    if (!data) return;
    const { variant } = data;
    await setVariantDrawing(db, variant.id, id === variant.like ? null : id);
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/ejercicio/[id]', params: { id: variant.exerciseId, variante: variant.id } });
  };

  const current = data ? drawingOf(data.variant) : null;
  const found = data ? findDrawings(data.drawings, query) : [];
  const alike = found.filter((d) => data && d.muscle === data.exercise.primaryMuscle);
  const others = found.filter((d) => !alike.includes(d));
  const list = (title: string, drawings: Drawing[]) =>
    drawings.length ? (
      <>
        <Txt variant="small" muted style={{ marginTop: space.sm }}>
          {title}
        </Txt>
        <Card>
          {drawings.map((d, i) => (
            <PickRow
              key={d.id}
              first={i === 0}
              name={d.exercise}
              detail={d.variant}
              selected={d.id === current}
              onPress={() => pick(d.id)}
            />
          ))}
        </Card>
      </>
    ) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl, gap: space.md },
      ]}
      keyboardShouldPersistTaps="handled">
      <ScreenTitle>{k.title}</ScreenTitle>
      <Txt muted>{k.intro}</Txt>
      <Wide style={{ marginTop: 6 }}>
        <SearchField placeholder={t.week.picker.search} value={query} onChangeText={setQuery} />
      </Wide>
      {data ? (
        <>
          {data.variant.drawing && !query.trim() ? (
            <Card>
              <PickRow first name={machine3D(data.variant.like) ? k.own : k.none} onPress={() => pick(null)} />
            </Card>
          ) : null}
          {list(k.sameMuscle(t.labels.muscles[data.exercise.primaryMuscle]), alike)}
          {list(k.others, others)}
          {found.length === 0 ? <Txt muted>{k.notFound}</Txt> : null}
        </>
      ) : (
        <Txt muted>{t.today.screen.loading}</Txt>
      )}
    </ScrollView>
  );
}
