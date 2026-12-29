// Lo que midió el reloj de un entreno, aparte de lo que calcula la app, y por qué los dos tiempos no son iguales.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { type GymWatch as Measured, loadGymWatch } from '@/db/watch';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { monthTime } from '@/ui/month-parts';
import { Card, Txt } from '@/ui/primitives';
import { clockPair } from '@/ui/summary-parts';
import { Rule, WatchCard, WatchHead, watchFigures } from '@/ui/watch-parts';
import { readWatch, useWatchVersion } from '@/ui/watch-sync';
import { rereadOn } from '@/ui/reread';

const LABEL_WIDTH = 84;

export function GymWatch({
  date,
  fresh,
  style,
}: {
  date: string;
  /** Se acaba de terminar: lo busca, y si todavía no llega, lo dice. */
  fresh?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.watch.measured;
  const version = useWatchVersion();
  const [m, setMeasured] = useState<Measured | null>(null);
  // Solo se espera si se pudo leer: sin permiso no va a llegar.
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!fresh) return;
    let alive = true;
    readWatch(db).then((result) => alive && setWaiting(result === 'listo'));
    return () => {
      alive = false;
    };
  }, [db, fresh]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      // Al llegar algo nuevo del reloj (`version`) se vuelve a leer.
      rereadOn(version);
      loadGymWatch(db, date).then((measured) => alive && setMeasured(measured));
      return () => {
        alive = false;
      };
    }, [db, date, version]),
  );
  if (m)
    return (
      <WatchCard
        title={k.title}
        note={m.avgBpm === null ? undefined : k.note}
        figures={watchFigures(m, t)}
        style={style}>
        <Rule />
        <TwoTimes measured={m} />
      </WatchCard>
    );
  return waiting ? (
    <Card style={[{ padding: space.lg }, style]}>
      <WatchHead title={k.title} note={k.waiting} />
    </Card>
  ) : null;
}

/** El tiempo del reloj y el de las series, cada uno en su lugar de la misma línea. */
function TwoTimes({ measured: { startedAt, endedAt, minutes, sets } }: { measured: Measured }) {
  const c = useTheme();
  const t = useT();
  const k = t.watch.measured;
  const from = Math.min(startedAt, sets.from);
  const to = Math.max(endedAt, sets.to);
  const place = (a: number, b: number) => ({ before: a - from, length: Math.max(1, b - a), after: to - b });
  const bars = [
    { label: k.watch, minutes, color: c.tone('#4A4A4A'), ink: c.text, at: place(startedAt, endedAt) },
    { label: k.sets, minutes: sets.minutes, color: c.accent, ink: c.onAccent, at: place(sets.from, sets.to) },
  ];
  const iso = (at: number) => new Date(at).toISOString();
  const hours = clockPair(iso(from), iso(to), t);
  return (
    <View style={{ gap: space.sm }}>
      {bars.map(({ label, minutes: time, color, ink, at }) => {
        const wide = at.length > (to - from) * 0.35;
        const text = (
          <Txt
            variant="small"
            numberOfLines={1}
            style={{ fontSize: 13, fontWeight: '600', color: wide ? ink : c.text }}>
            {monthTime(time, t)}
          </Txt>
        );
        return (
          <View key={label} accessible style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt variant="small" muted style={{ width: LABEL_WIDTH }}>
              {label}
            </Txt>
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <View style={{ flex: at.before }} />
              <View
                style={{
                  flex: at.length,
                  minWidth: 6,
                  height: 26,
                  borderRadius: 8,
                  backgroundColor: color,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {wide ? text : null}
              </View>
              <View style={{ flex: at.after }} />
            </View>
            {wide ? null : <View style={{ paddingLeft: space.sm }}>{text}</View>}
          </View>
        );
      })}
      <View style={{ paddingLeft: LABEL_WIDTH, flexDirection: 'row', justifyContent: 'space-between' }}>
        {hours.map((hour) => (
          <Txt key={hour} variant="small" muted style={{ fontSize: 13 }}>
            {hour}
          </Txt>
        ))}
      </View>
      <Txt variant="small" muted style={{ marginTop: 6 }}>
        {k.why}
      </Txt>
    </View>
  );
}
