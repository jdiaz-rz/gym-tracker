// «Medidas y fotos» en Progreso, solo si están activadas; y lo que dicen sus pantallas si no lo están.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getBodyLog, listMeasures } from '@/db/body-log';
import { type Measures, cmNumber } from '@/domain/body-log';
import { localDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

export function BodyLogCard() {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.bodyLog;
  const [data, setData] = useState<{ on: boolean; kinds: (keyof Measures)[]; all: Measures } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getBodyLog(db, localDate(new Date())), listMeasures(db)]).then(
        ([{ on, kinds }, all]) => alive && setData({ on, kinds, all }),
      );
      return () => {
        alive = false;
      };
    }, [db]),
  );
  if (!data?.on) return null;
  const last = data.kinds
    .filter((m) => data.all[m].length)
    .map((m) => `${k.kinds[m].toLowerCase()} ${cmNumber(data.all[m].at(-1)!.cm, t)} cm`);
  return (
    <>
      <SectionLabel>{k.title}</SectionLabel>
      <RowsCard>
        <SettingRow
          icon="bodyWeight"
          title={k.measures}
          detail={last.length ? k.lastOnes(last.join('; ')) : k.noMeasures}
          onPress={() => router.push('/medidas')}
        />
        <SettingRow icon="photo" title={k.photos} detail={k.photosHint} onPress={() => router.push('/fotos')} />
      </RowsCard>
    </>
  );
}

export function BodyLogOff() {
  const k = useT().bodyLog;
  return (
    <View style={{ marginTop: space.lg, gap: space.md }}>
      <Txt muted>{k.offHere}</Txt>
      <Wide>
        <Button
          title={k.goSettings}
          onPress={() => router.replace({ pathname: '/ajuste/[seccion]', params: { seccion: 'cuerpo' } })}
        />
      </Wide>
    </View>
  );
}
