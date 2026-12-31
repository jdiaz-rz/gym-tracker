import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getExercise, getVariant } from '@/db/catalog';
import { type Drawing, findDrawings, listDrawings, setVariantDrawing } from '@/db/machine-3d';
import type { Exercise, Variant } from '@/domain/catalog';
import { drawingOf, machine3D } from '@/domain/machine-3d';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { equipmentIcon } from '@/ui/equipment-shapes';
import { SearchField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { MachineThumb } from '@/ui/machine-thumb';
import { Wide } from '@/ui/pieces';
import { Button, Card, CheckMark, ScreenTitle, Txt } from '@/ui/primitives';
import { useFail } from '@/ui/use-fail';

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
  const [missing, setMissing] = useState(false);

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    (async () => {
      const variant = await getVariant(db, variante);
      const found = variant && (await getExercise(db, variant.exerciseId));
      if (!variant || !found) {
        if (alive) setMissing(true);
        return;
      }
      const { exercise } = found;
      const near = { exerciseId: exercise.id, muscle: exercise.primaryMuscle, equipment: variant.equipment };
      const drawings = await listDrawings(db, near);
      if (alive) setData({ exercise, variant, drawings });
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, variante, fail]);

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
  const now = data?.drawings.find((d) => d.id === current);
  const list = (title: string, drawings: Drawing[]) =>
    drawings.length ? (
      <>
        <Txt accessibilityRole="header" variant="heading" style={{ marginTop: 28, marginBottom: 10 }}>
          {title}
        </Txt>
        <Card style={{ paddingHorizontal: space.lg }}>
          {drawings.map((d, i) => (
            <DrawingRow key={d.id} first={i === 0} drawing={d} selected={d.id === current} onPress={() => pick(d.id)} />
          ))}
        </Card>
      </>
    ) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ScreenTitle>{k.title}</ScreenTitle>
      <Txt muted style={{ marginTop: 10, marginBottom: space.md }}>
        {k.intro}
      </Txt>
      {data && now ? (
        <Card style={{ padding: space.md, marginTop: space.sm, marginBottom: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <MachineThumb like={now.id} equipment={now.equipment} />
            <View style={{ flex: 1 }}>
              <Txt variant="small" muted>
                {k.now}
              </Txt>
              <Txt variant="subheading">{now.exercise}</Txt>
              <Txt variant="small" muted style={{ marginTop: 2 }}>
                {(data.variant.drawing ? k.chosen : k.usual)(now.variant)}
              </Txt>
            </View>
          </View>
          {data.variant.drawing ? (
            <View style={{ marginTop: space.md }}>
              {machine3D(data.variant.like) ? (
                <Button kind="secondary" title={k.own} onPress={() => pick(null)} />
              ) : (
                <Button kind="secondary" icon="trash" title={k.none} onPress={() => pick(null)} />
              )}
            </View>
          ) : null}
        </Card>
      ) : null}
      <Wide>
        <SearchField placeholder={k.search} value={query} onChangeText={setQuery} />
      </Wide>
      {data ? (
        <>
          {list(k.sameMuscle(t.labels.muscles[data.exercise.primaryMuscle]), alike)}
          {list(k.others, others)}
          {found.length === 0 ? (
            <Txt muted style={{ marginTop: space.lg }}>
              {k.notFound}
            </Txt>
          ) : null}
        </>
      ) : (
        <Txt muted style={{ marginTop: space.lg }}>
          {missing ? t.catalog.sheet.missing : t.today.screen.loading}
        </Txt>
      )}
    </ScrollView>
  );
}

/** Con qué se hace, el ejercicio y la variante; el que está puesto lleva su círculo. */
function DrawingRow({
  drawing: d,
  first,
  selected,
  onPress,
}: {
  drawing: Drawing;
  first: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 62,
        paddingVertical: space.sm,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.line,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name={equipmentIcon[d.equipment]} size={26} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '600' }}>{d.exercise}</Txt>
        <Txt variant="small" muted>
          {d.variant}
        </Txt>
      </View>
      {selected ? <CheckMark on size={28} /> : null}
    </Pressable>
  );
}
