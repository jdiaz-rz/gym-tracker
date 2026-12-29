// Armar los intervalos de la próxima salida, y guardarlos con nombre para repetirlos. `deporte`: para cuál.
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  clearNextIntervals,
  deleteIntervals,
  getNextIntervals,
  lastIntervals,
  listIntervals,
  saveIntervals,
  setNextIntervals,
} from '@/db/intervals';
import { normalize } from '@/domain/catalog';
import {
  type Intervals,
  type SavedIntervals,
  aboutMinutes,
  intervalsText,
  meters,
  minutes,
  nameOf,
  sameIntervals,
} from '@/domain/intervals';
import { localDate } from '@/domain/logging';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { IntervalEditor } from '@/ui/interval-editor';
import { TextButton, Wide } from '@/ui/pieces';
import { Button, CheckMark, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { RenameDialog } from '@/ui/rename-dialog';
import { RowsCard } from '@/ui/setting-rows';

/** Si se borraron todos los guardados. */
const PLAIN: Intervals = { warm: minutes(10), fast: meters(400), easy: minutes(1.5), reps: 6, cool: minutes(5) };

type State = { list: SavedIntervals[]; plan: Intervals; id: string | null; chosen: boolean };

export default function IntervalsScreen() {
  const { deporte } = useLocalSearchParams<{ deporte?: string }>();
  const sport = outingSport(deporte) ?? OUTING_SPORTS[0];
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.intervals;
  const [state, setState] = useState<State | null>(null);
  /** Poniendo nombre: a unos nuevos o a los elegidos. */
  const [naming, setNaming] = useState<'nuevo' | 'nombre' | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await listIntervals(db, sport.id);
      const chosen = await getNextIntervals(db, sport.id, localDate(new Date()));
      const plan = chosen ?? (await lastIntervals(db, sport.id)) ?? list[0]?.plan ?? PLAIN;
      const id = list.find((x) => sameIntervals(x.plan, plan))?.id ?? null;
      if (alive) setState({ list, plan, id, chosen: chosen !== null });
    })();
    return () => {
      alive = false;
    };
  }, [db, sport.id]);

  if (!state) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { list, plan, id } = state;
  const saved = list.find((x) => x.id === id) ?? null;
  const changed = saved !== null && !sameIntervals(saved.plan, plan);
  const reload = async (next: string | null) => {
    const all = await listIntervals(db, sport.id);
    const now = all.find((x) => x.id === next);
    setState({ ...state, list: all, id: next, plan: now?.plan ?? plan });
    setAsking(false);
  };
  const store = async (as: { id: string | null; name: string | null }, what: Intervals) =>
    reload(await saveIntervals(db, sport.id, { ...as, plan: what }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      {list.length ? (
        <>
          <SectionLabel>{k.saved}</SectionLabel>
          <RowsCard>
            {list.map((x) => (
              <SavedRow
                key={x.id}
                title={nameOf(x, t)}
                detail={intervalsText(x.plan, t)}
                selected={x.id === id}
                onPress={() => {
                  setState({ ...state, id: x.id, plan: x.plan });
                  setAsking(false);
                }}
              />
            ))}
          </RowsCard>
        </>
      ) : null}

      <SectionLabel>{k.build}</SectionLabel>
      <IntervalEditor plan={plan} sport={sport} onChange={(next) => setState({ ...state, plan: next })} />
      <Txt variant="small" muted style={{ marginTop: space.sm }}>
        {k.about(aboutMinutes(plan, sport))}
      </Txt>

      <Wide style={{ marginTop: space.xl, gap: space.sm }}>
        <Button
          title={k.use}
          onPress={async () => {
            await setNextIntervals(db, sport.id, localDate(new Date()), plan);
            router.back();
          }}
        />
        {state.chosen ? (
          <Button
            kind="secondary"
            title={k.remove}
            onPress={async () => {
              await clearNextIntervals(db, sport.id);
              router.back();
            }}
          />
        ) : null}
        {changed ? (
          <Button kind="secondary" title={k.saveChanges(nameOf(saved, t))} onPress={() => store(saved, plan)} />
        ) : null}
        {changed || !saved ? (
          <Button kind="secondary" title={k.saveNew} onPress={() => setNaming('nuevo')} />
        ) : asking ? (
          <Confirm
            text={k.deleteAsk(nameOf(saved, t))}
            yes={k.deleteYes}
            onYes={async () => {
              await deleteIntervals(db, sport.id, saved.id);
              await reload(null);
            }}
            onNo={() => setAsking(false)}
          />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.xl }}>
            <TextButton title={k.rename} onPress={() => setNaming('nombre')} />
            <TextButton title={k.delete(nameOf(saved, t))} onPress={() => setAsking(true)} />
          </View>
        )}
      </Wide>

      {naming ? (
        <RenameDialog
          title={k.name}
          current={naming === 'nombre' && saved ? nameOf(saved, t) : ''}
          original={null}
          onSave={async (name) => {
            const own = naming === 'nombre' ? id : null;
            if (list.some((x) => x.id !== own && normalize(nameOf(x, t)) === normalize(name))) return 'repetido';
            await store({ id: own, name }, plan);
            return 'listo';
          }}
          onClose={() => setNaming(null)}
        />
      ) : null}
    </ScrollView>
  );
}

function SavedRow({
  title,
  detail,
  selected,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 66,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      <CheckMark on={selected} />
    </Pressable>
  );
}
