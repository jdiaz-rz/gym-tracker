// Lo que midió el reloj de un entreno, aparte de lo que calcula la app.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { loadGymWatch } from '@/db/watch';
import type { GymWatch as Measured } from '@/domain/watch';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { FIGURE_GAP, Figure, clockRange } from '@/ui/summary-parts';
import { readWatch, useWatchVersion } from '@/ui/watch-sync';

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
  const c = useTheme();
  const db = useSQLiteContext();
  const t = useT();
  const k = t.watch.gym;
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
      void version;
      loadGymWatch(db, date).then((measured) => alive && setMeasured(measured));
      return () => {
        alive = false;
      };
    }, [db, date, version]),
  );
  if (!m && !waiting) return null;
  const iso = (at: number) => new Date(at).toISOString();
  const figures = m
    ? [
        { value: m.avgBpm, extra: ` ${k.bpm}`, label: k.average },
        { value: m.maxBpm, extra: ` ${k.bpm}`, label: k.max },
        { value: m.kcal, extra: ' kcal', label: k.calories },
      ].filter((f) => f.value !== null)
    : [];
  return (
    <View style={[{ paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border, gap: space.md }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="watch" size={26} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '600' }}>{k.title}</Txt>
          <Txt variant="small" muted>
            {m
              ? `${clockRange(iso(m.startedAt), iso(m.endedAt), t)}, ${t.month.time(Math.floor(m.minutes / 60), m.minutes % 60)}`
              : k.waiting}
          </Txt>
        </View>
      </View>
      {figures.length ? (
        <View style={{ flexDirection: 'row', gap: FIGURE_GAP }}>
          {figures.map((f, i) => (
            <Figure
              key={f.label}
              first={i === 0}
              value={f.value!.toLocaleString(t.common.locale)}
              extra={f.extra}
              label={f.label}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
