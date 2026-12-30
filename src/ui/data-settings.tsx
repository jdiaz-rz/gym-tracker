// El apartado «Tus datos» de Ajustes: lo que hay guardado, lo que se permitió y desde cuándo, la política y borrarlo todo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getBodyConsent } from '@/db/body-log';
import { countPhotos } from '@/db/body-photos';
import { type Stored, countStored, getConsent, withdrawHealth } from '@/db/consent';
import { getWatchConsent } from '@/db/watch';
import { fullDayMonth, localDate } from '@/domain/logging';
import type { Consent } from '@/domain/privacy';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { EraseAll } from '@/ui/erase-all-panel';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

import { Watch } from '../../modules/watch';

type Shown = {
  counts: Stored & { photos: number };
  consents: Record<'data' | 'health' | 'body' | 'watch', Consent | null>;
};
const KINDS = ['sessions', 'outings', 'weights', 'discomforts', 'measures', 'photos', 'watch'] as const;

export function DataSettings() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.privacy.mine;
  const today = localDate(new Date());
  const [data, setData] = useState<Shown | null>(null);
  const [asking, setAsking] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);

  const load = useCallback(async (): Promise<Shown> => {
    const [stored, photos, general, health, body, watch] = await Promise.all([
      countStored(db),
      countPhotos(),
      getConsent(db, 'datos'),
      getConsent(db, 'salud'),
      getBodyConsent(db),
      getWatchConsent(db),
    ]);
    return { counts: { ...stored, photos }, consents: { data: general, health, body, watch } };
  }, [db]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [load]),
  );
  if (!data) return null;

  const { counts, consents } = data;
  const day = (iso: string) => fullDayMonth(localDate(new Date(iso)), today, t);
  const state = (x: Consent | null) => (!x ? k.notGiven : x.until ? k.ended(day(x.until)) : k.since(day(x.at)));
  const withdraw = async () => {
    await withdrawHealth(db, new Date().toISOString());
    setData(await load());
    setAsking(false);
    setWithdrawn(true);
  };
  return (
    <View>
      <Txt style={{ color: c.textSoft }}>{k.intro}</Txt>

      <SectionLabel>{k.stored}</SectionLabel>
      <RowsCard>
        {KINDS.filter((x) => x === 'sessions' || counts[x] > 0).map((x) => (
          <View
            key={x}
            accessible
            style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ flex: 1 }}>{k.kinds[x]}</Txt>
            <Txt style={{ fontWeight: '600' }}>{counts[x].toLocaleString(t.common.locale)}</Txt>
          </View>
        ))}
      </RowsCard>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.fix}
      </Txt>

      <SectionLabel>{k.permissions}</SectionLabel>
      <RowsCard>
        <SettingRow icon="note" title={k.general} detail={`${state(consents.data)}. ${k.generalHint}`} />
        <SettingRow icon="discomfort" title={k.healthRow} detail={state(consents.health)} />
        <SettingRow
          icon="tape"
          title={k.bodyRow}
          detail={state(consents.body)}
          onPress={() => router.push('/ajuste/cuerpo')}
        />
        {Watch ? (
          <SettingRow
            icon="watch"
            title={k.watchRow}
            detail={state(consents.watch)}
            onPress={() => router.push('/ajuste/reloj')}
          />
        ) : null}
        <SettingRow icon="eye" title={k.policy} detail={k.policyHint} onPress={() => router.push('/politica')} />
      </RowsCard>

      <Wide style={{ marginTop: space.xl, gap: space.sm }}>
        {asking ? (
          <Confirm
            loose
            text={k.withdrawAsk}
            loses={k.withdrawLoses}
            keeps={k.withdrawKeeps}
            note={k.fileNote}
            yes={k.withdrawYes}
            onYes={withdraw}
            onNo={() => setAsking(false)}
          />
        ) : consents.health && !consents.health.until ? (
          <Button kind="secondary" title={k.withdraw} onPress={() => setAsking(true)} />
        ) : withdrawn ? (
          <Txt muted accessibilityLiveRegion="polite" style={{ marginHorizontal: space.md, marginBottom: space.sm }}>
            {k.withdrawn}
          </Txt>
        ) : null}
        <EraseAll />
      </Wide>
    </View>
  );
}
