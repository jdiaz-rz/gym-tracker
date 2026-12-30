// El apartado «Avisos» de Ajustes: cómo se ven, probar uno y escoger cuáles llegan.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';

import { getReminder } from '@/db/outing-plan';
import {
  getOutingVoice,
  getSplitAlerts,
  getTargetAlert,
  saveOutingVoice,
  saveSplitAlerts,
  saveTargetAlert,
} from '@/db/outings';
import { MONTH_OFFER_KEY } from '@/db/month';
import { type Clock, clockText } from '@/domain/outing-reminder';
import { endText } from '@/domain/rest-notice';
import { OUTING_SPORTS, type OutingSportId } from '@/domain/sports';
import { CAN_SPEAK, say } from '@/gps/recorder-alerts';
import { useT } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Warning } from '@/ui/pieces';
import { Button, CARD_BLEED, Card, SectionLabel, Txt } from '@/ui/primitives';
import { type Permission, allowAlerts, readPermission, testRestAlert } from '@/ui/rest-alerts';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useFlag } from '@/ui/settings-sections';

import { TodayWidget } from '../../modules/today-widget';

const NATIVE = Platform.OS !== 'web';

type Outings = {
  splits: boolean;
  arrive: boolean;
  voice: boolean;
  reminders: Partial<Record<OutingSportId, Clock | null>>;
};

export function AlertSettings() {
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const t = useT();
  const k = t.settings.alerts;
  const [permission, setPermission] = useState<Permission>('si');
  const [outings, setOutings] = useState<Outings | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const [ask, toggleAsk] = useFlag('today_changes_ask');
  const [month, toggleMonth] = useFlag(MONTH_OFFER_KEY);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([
        getSplitAlerts(db),
        getTargetAlert(db),
        getOutingVoice(db),
        Promise.all(OUTING_SPORTS.map(async ({ id }) => [id, await getReminder(db, id)] as const)),
      ]).then(
        ([splits, arrive, voice, at]) =>
          alive && setOutings({ splits, arrive, voice, reminders: Object.fromEntries(at) }),
      );
      return () => {
        alive = false;
      };
    }, [db]),
  );
  // El permiso se puede cambiar fuera de la app: se mira al abrir y al volver.
  useEffect(() => {
    let alive = true;
    const read = () => readPermission().then((p) => alive && setPermission(p));
    read();
    const listener = AppState.addEventListener('change', (state) => state === 'active' && read());
    return () => {
      alive = false;
      listener.remove();
    };
  }, []);

  if (!outings) return null;
  const switchVoice = async () => {
    const on = !outings.voice;
    setOutings({ ...outings, voice: on });
    setNoVoice(false);
    saveOutingVoice(db, on);
    // Al prenderla habla una vez: así se sabe si se oye.
    if (on) setNoVoice(!(await say(t.record.voice.sample)));
  };
  return (
    <View>
      {!NATIVE || permission === 'si' ? <Sample /> : <Off onAllow={async () => setPermission(await allowAlerts())} />}

      <SectionLabel>{k.groups.rest}</SectionLabel>
      <RowsCard>
        <SettingRow
          icon="rest"
          title={k.warn}
          detail={k.warnHint}
          on={rest.alerts.warn}
          onPress={() => rest.setAlert('warn', !rest.alerts.warn)}
        />
        <SettingRow
          icon="bell"
          title={k.end}
          detail={k.endHint}
          on={rest.alerts.end}
          onPress={() => rest.setAlert('end', !rest.alerts.end)}
        />
        <SettingRow
          icon="lock"
          title={k.live}
          detail={k.liveHint}
          on={rest.alerts.live}
          onPress={() => rest.setAlert('live', !rest.alerts.live)}
        />
      </RowsCard>

      <SectionLabel>{k.groups.outings}</SectionLabel>
      <RowsCard>
        <SettingRow
          icon="vibration"
          title={k.split}
          detail={k.splitHint}
          on={outings.splits}
          onPress={() => {
            setOutings({ ...outings, splits: !outings.splits });
            saveSplitAlerts(db, !outings.splits);
          }}
        />
        {CAN_SPEAK ? (
          <SettingRow icon="voice" title={k.voice} detail={k.voiceHint} on={outings.voice} onPress={switchVoice} />
        ) : null}
        <SettingRow
          icon="goal"
          title={k.arrive}
          detail={k.arriveHint}
          on={outings.arrive}
          onPress={() => {
            setOutings({ ...outings, arrive: !outings.arrive });
            saveTargetAlert(db, !outings.arrive);
          }}
        />
      </RowsCard>
      {noVoice ? <Warning>{t.record.voice.missing}</Warning> : null}

      <SectionLabel>{k.groups.reminders}</SectionLabel>
      <RowsCard>
        {OUTING_SPORTS.map(({ id, icon }) => {
          const at = outings.reminders[id];
          return (
            <SettingRow
              key={id}
              icon={icon}
              title={t.sports.names[id]}
              detail={k.reminderHint}
              value={at ? clockText(at, t) : k.reminderOff}
              onPress={() => router.push({ pathname: '/plan', params: { deporte: id } })}
            />
          );
        })}
      </RowsCard>

      <SectionLabel>{k.groups.inside}</SectionLabel>
      <RowsCard>
        <SettingRow
          icon="todayChanges"
          title={t.settings.today.title}
          detail={ask ? t.settings.today.on : t.settings.today.off}
          on={ask}
          onPress={toggleAsk}
        />
        <SettingRow icon="week" title={k.month} detail={k.monthHint} on={month} onPress={toggleMonth} />
      </RowsCard>

      {IPHONE ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.widgetByHand}
        </Txt>
      ) : null}
      {TodayWidget ? (
        <>
          <SectionLabel>{k.groups.home}</SectionLabel>
          <RowsCard>
            <SettingRow icon="today" title={k.widget} detail={k.widgetHint} onPress={() => router.push('/widget')} />
          </RowsCard>
        </>
      ) : null}
    </View>
  );
}

/** Cómo se ve el aviso al acabar el descanso, con su prueba. */
function Sample() {
  const c = useTheme();
  const t = useT();
  const k = t.settings.alerts;
  const [test, setTest] = useState<'idle' | 'sent' | 'denied'>('idle');
  const { title, body } = endText(k.sample, t);
  return (
    <View style={{ marginHorizontal: -CARD_BLEED, gap: space.sm }}>
      <View
        accessibilityLabel={`${k.looks} ${title}. ${body}`}
        accessible
        style={{
          padding: space.lg,
          borderRadius: 26,
          borderWidth: 1,
          borderColor: c.tone('#3A3A3A'),
          backgroundColor: c.floating,
          gap: space.sm,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: c.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name="allSports" size={16} color={c.onAccent} mono />
          </View>
          <Txt variant="small" muted>
            Fortka
          </Txt>
          <Txt variant="small" muted>
            {k.now}
          </Txt>
        </View>
        <View>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {body}
          </Txt>
        </View>
      </View>
      {NATIVE ? (
        <Button
          kind="secondary"
          icon="vibration"
          title={k.test}
          onPress={async () => setTest((await testRestAlert()) ? 'sent' : 'denied')}
        />
      ) : null}
      <View style={{ marginHorizontal: CARD_BLEED, gap: space.sm }}>
        {test === 'idle' ? null : (
          <Txt variant="small" style={{ color: test === 'denied' ? c.warning : c.text }}>
            {test === 'denied' ? k.denied : k.sent}
          </Txt>
        )}
        {IPHONE ? null : (
          <Txt variant="small" muted>
            {NATIVE ? k.screenOn : k.web}
          </Txt>
        )}
      </View>
    </View>
  );
}

/** Sin permiso de notificaciones. */
function Off({ onAllow }: { onAllow: () => void }) {
  const c = useTheme();
  const k = useT().settings.alerts;
  return (
    <Card style={{ padding: space.lg, gap: 14, borderWidth: 1, borderColor: c.warning }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={30} color={c.warning} mono />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="subheading">{k.offTitle}</Txt>
          <Txt style={{ color: c.textSoft }}>{k.offText}</Txt>
        </View>
      </View>
      <Button title={k.allow} onPress={onAllow} />
    </Card>
  );
}
