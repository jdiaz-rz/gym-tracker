// Ajustes: lo que se prende y apaga se cambia aquí mismo; lo demás abre su apartado.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { APP_VERSION } from '@/ui/this-phone';

import { getBodyLog } from '@/db/body-log';
import { getAutoBackup } from '@/db/auto-backup';
import { type CloudState, getCloudState } from '@/db/cloud-code';
import { type DeloadSettings, getDeloadSettings } from '@/db/deload';
import { type Body, loadBody } from '@/db/discomfort';
import { getProfile } from '@/db/profile';
import { CALORIES_KEY } from '@/db/calories';
import { getSetting } from '@/db/settings';
import { isWatchOn } from '@/db/watch';
import { localDate } from '@/domain/logging';
import { levelOf, pointsOf } from '@/domain/level';
import { type PlateSetup, parseSetup, plateText } from '@/domain/plates';
import type { Profile } from '@/domain/profile';
import { formatRest } from '@/domain/routine';
import { useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { accountDetail } from '@/ui/account';
import { CAN_ENTER } from '@/ui/cloud-enter';
import { useCloudVersion } from '@/ui/cloud-sync';
import { capital, daysAgo, newestFile } from '@/ui/copy-when';
import { deloadDetail } from '@/ui/deload-ui';
import { discomfortDetail } from '@/ui/discomfort-ui';
import { Icon, type IconName } from '@/ui/icon';
import { useGains } from '@/ui/level-parts';
import { useNews } from '@/ui/news';
import { PLATES_KEY } from '@/ui/plates';
import { CARD_BLEED, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { profileDetail } from '@/ui/profile-section';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow, useFold } from '@/ui/setting-rows';
import { CalendarSettings, LanguageSettings, Machine3DSettings, useFlag } from '@/ui/settings-sections';
import { ThemeSettings } from '@/ui/theme-settings';

import { Watch } from '../../modules/watch';

type Status = {
  deload: DeloadSettings;
  profile: Profile;
  body: Body;
  plates: PlateSetup;
  watch: boolean;
  bodyLog: boolean;
  cloud: CloudState;
  /** La última copia en archivo. */
  copy: ReturnType<typeof newestFile>;
};

/** Los renglones ya traen su aire. */
const FLAT = { paddingVertical: 0 };

const open = (seccion: string) => () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion } });

export default function SettingsScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const t = useT();
  const k = t.settings;
  const today = localDate(new Date());
  const [s, setS] = useState<Status | null>(null);
  const [prefill, togglePrefill] = useFlag('suggest_prefill');
  const [calories, toggleCalories] = useFlag(CALORIES_KEY);
  // Sin nivel a la vista también se dice «Oculto».
  const gains = useGains(today);
  const news = useNews();
  const cloudVersion = useCloudVersion();
  const fold = useFold<'tema' | 'idioma' | 'calendario' | '3d'>();

  useFocusEffect(
    useCallback(() => {
      // También cambia al subir una copia a la nube.
      if (cloudVersion < 0) return;
      let alive = true;
      Promise.all([
        getDeloadSettings(db),
        getProfile(db),
        loadBody(db, today),
        getSetting(db, PLATES_KEY),
        isWatchOn(db),
        getBodyLog(db, today),
        getCloudState(db),
        getSetting(db, 'backup_last'),
        getAutoBackup(db),
      ]).then(
        ([deload, profile, body, plates, watch, bodyLog, cloud, last, auto]) =>
          alive &&
          setS({
            deload,
            profile,
            body,
            plates: parseSetup(plates),
            watch,
            bodyLog: bodyLog.on,
            cloud,
            copy: newestFile(last, auto),
          }),
      );
      return () => {
        alive = false;
      };
    }, [db, today, cloudVersion]),
  );

  /** Ni en un archivo ni en la nube. */
  const noCopy = s !== null && !s.copy && !s.cloud.last;
  const setup = s?.plates ?? parseSetup(null);
  const bar = setup.bars.kg.barra;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.titles.settings}</ScreenTitle>
      <View style={{ marginTop: space.xl, marginHorizontal: -CARD_BLEED, flexDirection: 'row', gap: space.sm }}>
        <BigTile
          icon="profile"
          title={k.sections.perfil}
          detail={profileDetail(s?.profile ?? null, t)}
          onPress={open('perfil')}
        />
        <BigTile
          icon="discomfort"
          title={k.sections.molestias}
          detail={discomfortDetail(s?.body ?? null, t)}
          onPress={open('molestias')}
        />
      </View>

      <SectionLabel>{k.groups.training}</SectionLabel>
      <RowsCard style={FLAT}>
        <SettingRow
          icon="rest"
          title={k.sections.descanso}
          detail={rest.autostart ? k.detail.restAuto : k.detail.restManual}
          value={formatRest(rest.normal, t)}
          onPress={open('descanso')}
        />
        <SettingRow
          icon="plates"
          title={k.sections.discos}
          detail={t.plates.settings.detail(bar === null ? null : `${plateText(bar, t)} kg`, setup.plates.kg.length)}
          onPress={open('discos')}
        />
        <SettingRow
          icon="deload"
          title={k.sections.descarga}
          detail={deloadDetail(s?.deload ?? null, t)}
          onPress={open('descarga')}
        />
        <SettingRow
          icon="suggested"
          title={k.suggest.title}
          detail={prefill ? k.suggest.on : k.suggest.off}
          on={prefill}
          onPress={togglePrefill}
        />
      </RowsCard>

      <SectionLabel>{Watch ? k.groups.alerts : k.alerts.row}</SectionLabel>
      <RowsCard style={FLAT}>
        <SettingRow icon="bell" title={k.alerts.row} detail={k.alerts.detail} onPress={open('avisos')} />
        {Watch ? (
          <SettingRow
            icon="watch"
            title={t.watch.row}
            detail={t.watch.rowOff}
            value={s?.watch ? t.watch.rowOn : undefined}
            onPress={open('reloj')}
          />
        ) : null}
      </RowsCard>

      <SectionLabel>{k.groups.advance}</SectionLabel>
      <RowsCard style={FLAT}>
        <SettingRow
          icon="level"
          title={t.level.title}
          detail={gains ? t.level.showOn : t.level.showOff}
          value={gains ? String(levelOf(pointsOf(gains)).level) : undefined}
          onPress={() => router.push('/nivel')}
        />
        <SettingRow
          icon="tape"
          title={t.bodyLog.title}
          detail={t.bodyLog.row}
          value={s ? (s.bodyLog ? k.state.yes : k.state.no) : undefined}
          onPress={open('cuerpo')}
        />
      </RowsCard>

      <SectionLabel>{k.groups.look}</SectionLabel>
      <RowsCard style={FLAT}>
        <ThemeSettings {...fold('tema')} />
        <LanguageSettings {...fold('idioma')} />
        <CalendarSettings {...fold('calendario')} />
        <Machine3DSettings {...fold('3d')} />
        <SettingRow
          icon="calories"
          title={t.calories.settings.title}
          detail={calories ? t.calories.settings.on : t.calories.settings.off}
          on={calories}
          onPress={toggleCalories}
        />
      </RowsCard>

      <SectionLabel>{k.groups.data}</SectionLabel>
      <RowsCard style={FLAT}>
        {CAN_ENTER ? (
          <SettingRow
            icon="cloud"
            title={k.sections.cuenta}
            detail={accountDetail(s?.cloud ?? null, today, t)}
            onPress={() => router.push('/cuenta')}
          />
        ) : null}
        <SettingRow
          icon="export"
          title={k.groups.backup}
          detail={t.backup.row}
          value={s?.copy ? capital(t.common.ago(daysAgo(s.copy.at, today))) : noCopy ? k.state.noBackup : undefined}
          warn={noCopy}
          onPress={() => router.push('/copia')}
        />
        <SettingRow icon="lock" title={t.privacy.mine.page} detail={t.privacy.mine.row} onPress={open('datos')} />
        <SettingRow
          icon="note"
          title={t.privacy.legal.row}
          detail={t.privacy.legal.rowHint}
          onPress={() => router.push('/politica')}
        />
      </RowsCard>

      <SectionLabel>{k.groups.help}</SectionLabel>
      <RowsCard style={FLAT}>
        <SettingRow
          icon="message"
          title={t.problem.title}
          detail={t.problem.row}
          onPress={() => router.push('/problema')}
        />
        {news.length ? (
          <SettingRow
            icon="star"
            title={t.news.title}
            detail={t.news.row}
            value={APP_VERSION}
            onPress={() => router.push('/novedades')}
          />
        ) : null}
      </RowsCard>
    </ScrollView>
  );
}

function BigTile({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 132,
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: c.surface,
        gap: 22,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Icon name={icon} size={32} />
      <View>
        <Txt variant="heading" maxFontSizeMultiplier={1.1} style={{ fontSize: 18 }}>
          {title}
        </Txt>
        <Txt variant="small" muted numberOfLines={3}>
          {detail}
        </Txt>
      </View>
    </Pressable>
  );
}
