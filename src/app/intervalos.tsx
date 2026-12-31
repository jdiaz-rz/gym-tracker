// Armar los intervalos de la próxima salida, y guardarlos con nombre para repetirlos. `deporte`: para cuál.
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, View } from 'react-native';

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
  legAmount,
  meters,
  minutes,
  nameOf,
  sameIntervals,
} from '@/domain/intervals';
import { localDate } from '@/domain/logging';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { Confirm } from '@/ui/confirm';
import { IntervalEditor } from '@/ui/interval-editor';
import { TextButton, Wide } from '@/ui/pieces';
import { LegBars } from '@/ui/leg-bars';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { RenameDialog } from '@/ui/rename-dialog';
import { useFail } from '@/ui/use-fail';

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
  const row = useRef<ScrollViewInstance>(null);
  /** Con varios guardados, el elegido puede quedar por fuera. */
  const show = (x: number) => row.current?.scrollTo({ x: Math.max(0, x - space.xl), animated: false });

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await listIntervals(db, sport.id);
      const chosen = await getNextIntervals(db, sport.id, localDate(new Date()));
      const plan = chosen ?? (await lastIntervals(db, sport.id)) ?? list[0]?.plan ?? PLAIN;
      const id = list.find((x) => sameIntervals(x.plan, plan))?.id ?? null;
      if (alive) setState({ list, plan, id, chosen: chosen !== null });
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, sport.id, fail]);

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
        <ScrollView
          ref={row}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: space.lg, marginHorizontal: -space.xl, flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: space.md, gap: space.sm }}>
          {list.map((x) => (
            <Preset
              key={x.id}
              title={nameOf(x, t)}
              selected={x.id === id && !changed}
              onPlace={show}
              onPress={() => {
                setState({ ...state, id: x.id, plan: x.plan });
                setAsking(false);
              }}
            />
          ))}
          {saved && !changed ? null : <Preset title={k.own} selected onPlace={show} />}
        </ScrollView>
      ) : null}

      <Card style={{ marginTop: space.sm, padding: space.lg, gap: 14 }}>
        <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Amount text={`${aboutMinutes(plan, sport)} min`} size={44} unitSize={22} strong />
          </View>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {k.short(plan.reps, legAmount(plan.fast, t))}
          </Txt>
        </View>
        <LegBars plan={plan} height={92} label={intervalsText(plan, t)} />
        <View style={{ flexDirection: 'row', gap: space.lg }}>
          <Mark color={c.accentBright} text={k.legs.rapido} />
          <Mark color={c.tone('#8F8F8F')} text={k.legs.suave} />
        </View>
      </Card>
      <View style={{ height: space.sm }} />
      <IntervalEditor plan={plan} sport={sport} onChange={(next) => setState({ ...state, plan: next })} />

      <Wide style={{ marginTop: space.lg, gap: space.sm }}>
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

      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.alerts}
      </Txt>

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

function Mark({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: color }} />
      <Txt variant="small" muted>
        {text}
      </Txt>
    </View>
  );
}

function Preset({
  title,
  selected,
  onPlace,
  onPress,
}: {
  title: string;
  selected: boolean;
  /** Dónde quedó el elegido al abrir. */
  onPlace: (x: number) => void;
  onPress?: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      disabled={!onPress}
      onLayout={selected ? (e) => onPlace(e.nativeEvent.layout.x) : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 46,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        backgroundColor: selected ? c.text : c.surfaceRaised,
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}>
      <Txt style={{ fontWeight: '600', color: selected ? c.background : c.text }}>{title}</Txt>
    </Pressable>
  );
}
