// El apartado «Tus datos» de Ajustes: lo que hay guardado, lo que se permitió y desde cuándo, la política y borrarlo todo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { getBodyConsent } from '@/db/body-log';
import { countPhotos } from '@/db/body-photos';
import { type Stored, countStored, getConsent, withdrawHealth } from '@/db/consent';
import { lastOutingSport } from '@/db/outings';
import { getWatchConsent } from '@/db/watch';
import { fullDayMonth, localDate } from '@/domain/logging';
import { type Consent, isGiven } from '@/domain/privacy';
import type { OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { CAN_ENTER } from '@/ui/cloud-enter';
import { Confirm } from '@/ui/confirm';
import { EraseAll } from '@/ui/erase-all-panel';
import { Wide } from '@/ui/pieces';
import { Card, CheckMark, SectionLabel, Txt } from '@/ui/primitives';
import { askHealth, useAsking } from '@/ui/privacy-gate';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

import { Watch } from '../../modules/watch';
import { useFail } from '@/ui/use-fail';

type Shown = {
  counts: Stored & { photos: number };
  consents: Record<'data' | 'health' | 'body' | 'watch' | 'cloud', Consent | null>;
  lastSport: OutingSportId | null;
};
const KINDS = ['sessions', 'outings', 'weights', 'discomforts', 'indications', 'measures', 'photos', 'watch'] as const;
type Kind = (typeof KINDS)[number];

export function DataSettings() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.privacy.mine;
  const today = localDate(new Date());
  const [data, setData] = useState<Shown | null>(null);
  /** Lo que se esté preguntando encima: al responder, lo de aquí cambia. */
  const pending = useAsking()?.id;
  const [asking, setAsking] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);

  const load = useCallback(async (): Promise<Shown> => {
    const [stored, photos, general, health, body, watch, cloud, lastSport] = await Promise.all([
      countStored(db),
      countPhotos(),
      getConsent(db, 'datos'),
      getConsent(db, 'salud'),
      getBodyConsent(db),
      getWatchConsent(db),
      getConsent(db, 'nube'),
      lastOutingSport(db),
    ]);
    return { counts: { ...stored, photos }, consents: { data: general, health, body, watch, cloud }, lastSport };
  }, [db]);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      if (pending) return;
      let alive = true;
      load()
        .then((d) => alive && setData(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [load, pending, fail]),
  );
  if (!data) return null;

  const { counts, consents, lastSport } = data;
  const day = (iso: string) => fullDayMonth(localDate(new Date(iso)), today, t);
  const state = (x: Consent | null) => (!x ? k.notGiven : x.until ? k.ended(day(x.until)) : k.since(day(x.at)));
  const health = isGiven('salud', consents.health);
  const withdraw = async () => {
    await withdrawHealth(db, new Date().toISOString());
    setData(await load());
    setAsking(false);
    setWithdrawn(true);
  };
  const toggleHealth = async () => {
    if (health) return setAsking(true);
    if (!(await askHealth(db, true))) return;
    setWithdrawn(false);
    setData(await load());
  };
  const year = today.slice(0, 4);
  /** A dónde se va a corregir o borrar cada cosa. */
  const open: Record<Kind, () => void> = {
    sessions: () => router.push({ pathname: '/calendario/[anio]', params: { anio: year } }),
    outings: () =>
      router.push({
        pathname: '/calendario-salidas/[anio]',
        params: { anio: year, ...(lastSport ? { deporte: lastSport } : null) },
      }),
    weights: () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } }),
    discomforts: () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'molestias' } }),
    indications: () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'molestias' } }),
    measures: () => router.push('/medidas'),
    photos: () => router.push('/fotos'),
    watch: () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'reloj' } }),
  };
  const shown = KINDS.filter((x) => x === 'sessions' || counts[x] > 0);
  const lines = Array.from({ length: Math.ceil(shown.length / 3) }, (_, i) => shown.slice(i * 3, i * 3 + 3));
  return (
    <View>
      <Txt style={{ marginTop: -space.sm, color: c.textSoft }}>{CAN_ENTER ? k.introCloud : k.intro}</Txt>
      {withdrawn ? (
        <Card style={{ marginTop: space.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <CheckMark on size={30} />
          <View accessible accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            <Txt variant="subheading">{k.withdrawn}</Txt>
            <Txt variant="small" muted>
              {k.withdrawnHint}
            </Txt>
          </View>
        </Card>
      ) : null}

      <SectionLabel>{k.stored}</SectionLabel>
      <Wide style={{ gap: space.sm }}>
        {lines.map((line) => (
          <View key={line[0]} style={{ flexDirection: 'row', gap: space.sm }}>
            {[0, 1, 2].map((i) => {
              const x = line[i];
              return x ? (
                <Tile
                  key={i}
                  value={counts[x].toLocaleString(t.common.locale)}
                  label={k.kinds[x](counts[x])}
                  onPress={open[x]}
                />
              ) : (
                <View key={i} style={{ flex: 1, padding: 14 }} />
              );
            })}
          </View>
        ))}
      </Wide>
      <Txt variant="small" muted style={{ marginTop: 10 }}>
        {k.fix}
      </Txt>

      <SectionLabel>{k.permissions}</SectionLabel>
      <RowsCard style={{ paddingVertical: 0 }}>
        <SettingRow icon="note" title={k.general} detail={`${state(consents.data)}. ${k.generalHint}`} ready />
        <SettingRow
          icon="pulse"
          title={k.healthRow}
          detail={state(consents.health)}
          on={health}
          onPress={toggleHealth}
        />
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
        {CAN_ENTER && consents.cloud ? (
          <SettingRow
            icon="cloud"
            title={k.cloudRow}
            detail={state(consents.cloud)}
            onPress={() => router.push('/cuenta')}
          />
        ) : null}
      </RowsCard>
      <RowsCard style={{ marginTop: space.sm, paddingVertical: 0 }}>
        <SettingRow
          icon="note"
          title={t.privacy.legal.row}
          detail={k.policyHint}
          onPress={() => router.push('/politica')}
        />
      </RowsCard>

      <Wide style={{ marginTop: 20 }}>
        <EraseAll />
      </Wide>
      {asking ? (
        <Confirm
          sheet
          text={k.withdrawAsk}
          loses={k.withdrawLoses}
          keeps={k.withdrawKeeps}
          note={k.fileNote}
          yes={k.withdrawYes}
          onYes={withdraw}
          onNo={() => setAsking(false)}
        />
      ) : null}
    </View>
  );
}

/** Cuánto hay de una cosa; al tocarlo abre donde se corrige. */
function Tile({ value, label, onPress }: { value: string; label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 92,
        padding: 14,
        borderRadius: 18,
        backgroundColor: c.surface,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Txt variant="heading" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 28, lineHeight: 31 }}>
        {value}
      </Txt>
      <Txt variant="small" muted maxFontSizeMultiplier={1.1} style={{ marginTop: space.xs, lineHeight: 18 }}>
        {label}
      </Txt>
    </Pressable>
  );
}
