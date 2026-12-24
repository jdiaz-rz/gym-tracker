// Antes de grabar una salida: cómo está la señal del GPS, el aviso de cada kilómetro y el botón de iniciar.
import * as Location from 'expo-location';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { getSplitAlerts, saveSplitAlerts } from '@/db/outings';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { startRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, ScreenTitle, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

/** Con este error o menos (metros) la distancia sale bien desde el primer momento. */
const GOOD_ERROR = 20;

/** El error de la señal mientras se espera: null si la está buscando, undefined si falta el permiso. */
function useSignal(): number | null | undefined {
  const [error, setError] = useState<number | null>();
  useEffect(() => {
    let alive = true;
    let watch: Location.LocationSubscription | null = null;
    (async () => {
      // Solo si ya dio el permiso: pedirlo espera a que toque «Iniciar».
      if (!(await Location.getForegroundPermissionsAsync()).granted || !alive) return;
      setError(null);
      const started = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000 },
        ({ coords }) => alive && setError(coords.accuracy),
      );
      if (alive) watch = started;
      else started.remove();
    })().catch(() => undefined);
    return () => {
      alive = false;
      watch?.remove();
    };
  }, []);
  return error;
}

export function RecordStart({ sport }: { sport: OutingSport & { id: OutingSportId } }) {
  const t = useT();
  const k = t.record;
  const db = useSQLiteContext();
  const error = useSignal();
  const [alerts, setAlerts] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getSplitAlerts(db).then((on) => alive && setAlerts(on));
    return () => {
      alive = false;
    };
  }, [db]);

  const start = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const why = await startRecording(sport.id, alerts);
      if (why) setProblem(k.problems[why]);
    } catch (e) {
      setProblem(k.problems.error(e instanceof Error ? e.message : String(e)));
    }
    setBusy(false);
  };
  const signal =
    error === undefined
      ? k.signal.unknown
      : error === null
        ? k.signal.searching
        : (error <= GOOD_ERROR ? k.signal.ready : k.signal.weak)(Math.max(1, Math.round(error)));

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: 18 }}>
        <ScreenTitle room={230} style={{ flex: 1 }}>
          {k.title.replace(' ', '\n')}
        </ScreenTitle>
        <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
          <Icon name={sport.icon} size={72} />
        </View>
      </View>
      <RowsCard>
        <SettingRow icon="route" title={k.signal.title} detail={signal} />
        <SettingRow
          icon="vibration"
          title={k.alerts.title(sport.splitM / 1000)}
          detail={k.alerts.detail}
          on={alerts}
          onPress={() => {
            setAlerts(!alerts);
            saveSplitAlerts(db, !alerts);
          }}
        />
      </RowsCard>
      <Wide style={{ marginTop: space.xl, gap: space.md }}>
        {problem ? <Warning>{problem}</Warning> : null}
        <Button title={k.go} icon="play" disabled={busy} onPress={start} />
      </Wide>
      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Txt>{k.screenOff}</Txt>
        <Txt variant="small" muted>
          {k.privacy}
        </Txt>
      </View>
    </>
  );
}
