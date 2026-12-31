// Las salidas del reloj: la tarjeta que ofrece agregar una que solo midió él, y sus números en el detalle de una salida.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import {
  type WatchOuting,
  addWatchOuting,
  loadOutingWatch,
  settleWatchOutings,
  skipWatchOuting,
  undoWatchOuting,
} from '@/db/watch-outings';
import { capitalize, shortDate } from '@/domain/logging';
import type { OutingSportId } from '@/domain/sports';
import type { OutingWatch } from '@/domain/watch-outings';
import { addDays, relativeDay } from '@/domain/week';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Button } from '@/ui/primitives';
import { clockPair } from '@/ui/summary-parts';
import { UndoLine } from '@/ui/undo-line';
import { WatchCard, watchFigures } from '@/ui/watch-parts';
import { useWatchVersion } from '@/ui/watch-sync';
import { rereadOn } from '@/ui/reread';
import { useBusy } from '@/ui/use-busy';

/** `onChanged`: se agregó una salida o se quitó. */
export function WatchOffer({
  sport,
  today,
  onChanged,
}: {
  sport: OutingSportId;
  today: string;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.watch.offer;
  const version = useWatchVersion();
  const [pending, setPending] = useState<WatchOuting[]>([]);
  const [last, setLast] = useState<{ workout: WatchOuting; added: boolean } | null>(null);
  const [busy, setBusy] = useBusy();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      // Al llegar algo nuevo del reloj (`version`) se vuelve a leer.
      rereadOn(version);
      settleWatchOutings(db).then((list) => alive && setPending(list));
      return () => {
        alive = false;
      };
    }, [db, version]),
  );
  const run = async (change: () => Promise<unknown>, next: typeof last) => {
    setBusy(true);
    await change();
    setPending(await settleWatchOutings(db));
    setLast(next);
    setBusy(false);
    onChanged();
  };
  // De a una, la más nueva: con las de un mes encima no se vería nada más.
  const w = pending.find((p) => p.kind === sport);
  const done = last?.workout.kind === sport ? last : null;
  if (!w && !done) return null;
  const hours = w ? clockPair(new Date(w.startedAt).toISOString(), new Date(w.endedAt).toISOString(), t) : null;
  return (
    <View style={{ marginBottom: space.sm }}>
      {done ? (
        <UndoLine
          text={done.added ? k.added[sport] : k.skipped}
          onUndo={() => (busy ? undefined : run(() => undoWatchOuting(db, done.workout), null))}
        />
      ) : null}
      {w && hours ? (
        <WatchCard
          title={k.title[sport]}
          note={k.when(
            capitalize(w.date > addDays(today, -7) ? relativeDay(w.date, today, t) : shortDate(w.date, t)),
            ...hours,
          )}
          figures={watchFigures(
            { distanceM: w.distanceM, steps: w.steps, avgBpm: w.avgBpm, kcal: w.steps === null ? w.kcal : null },
            t,
          )}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                tight
                title={k.add}
                disabled={busy}
                onPress={() => run(() => addWatchOuting(db, w), { workout: w, added: true })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                tight
                kind="secondary"
                title={k.skip}
                disabled={busy}
                onPress={() => run(() => skipWatchOuting(db, w), { workout: w, added: false })}
              />
            </View>
          </View>
        </WatchCard>
      ) : null}
    </View>
  );
}

/** Lo que midió el reloj de una salida ya anotada. No sale si no midió nada. */
export function OutingWatchCard({ id, style }: { id: string; style?: StyleProp<ViewStyle> }) {
  const db = useSQLiteContext();
  const t = useT();
  const version = useWatchVersion();
  const [m, setMeasured] = useState<OutingWatch | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      rereadOn(version);
      loadOutingWatch(db, id).then((measured) => alive && setMeasured(measured));
      return () => {
        alive = false;
      };
    }, [db, id, version]),
  );
  const figures = m ? watchFigures(m, t) : [];
  if (!m || !figures.length) return null;
  return (
    <WatchCard
      title={t.watch.measured.title}
      note={m.avgBpm === null ? undefined : t.watch.measured.note}
      figures={figures}
      style={style}
    />
  );
}
