// Ajustes: lo que se prende y apaga se cambia aquí mismo; lo demás abre su apartado.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getBodyLog } from '@/db/body-log';
import { type DeloadSettings, getDeloadSettings } from '@/db/deload';
import { type Body, loadBody } from '@/db/discomfort';
import { getProfile } from '@/db/profile';
import { CALORIES_KEY } from '@/db/calories';
import { LEVEL_SHOWN } from '@/db/level';
import { getSetting } from '@/db/settings';
import { isWatchOn } from '@/db/watch';
import { localDate } from '@/domain/logging';
import { type PlateSetup, parseSetup, plateText } from '@/domain/plates';
import type { Profile } from '@/domain/profile';
import { formatRest } from '@/domain/routine';
import { useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { BackupSection } from '@/ui/backup-section';
import { deloadDetail } from '@/ui/deload-ui';
import { discomfortDetail } from '@/ui/discomfort-ui';
import { Icon, type IconName } from '@/ui/icon';
import { PLATES_KEY } from '@/ui/plates';
import { CARD_BLEED, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { profileDetail } from '@/ui/profile-section';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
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
};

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
  const [level] = useFlag(LEVEL_SHOWN);
  const [calories, toggleCalories] = useFlag(CALORIES_KEY);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([
        getDeloadSettings(db),
        getProfile(db),
        loadBody(db, today),
        getSetting(db, PLATES_KEY),
        isWatchOn(db),
        getBodyLog(db, today),
      ]).then(
        ([deload, profile, body, plates, watch, bodyLog]) =>
          alive && setS({ deload, profile, body, plates: parseSetup(plates), watch, bodyLog: bodyLog.on }),
      );
      return () => {
        alive = false;
      };
    }, [db, today]),
  );

  const setup = s?.plates ?? parseSetup(null);
  const bar = setup.bars.kg.barra;
  const time = formatRest(rest.normal, t);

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
      <RowsCard>
        <SettingRow
          icon="rest"
          title={k.sections.descanso}
          detail={rest.autostart ? k.detail.restAuto(time) : k.detail.restManual(time)}
          onPress={open('descanso')}
        />
        {Watch ? (
          <SettingRow
            icon="watch"
            title={t.watch.row}
            detail={s?.watch ? t.watch.rowOn : t.watch.rowOff}
            onPress={open('reloj')}
          />
        ) : null}
        <SettingRow
          icon="level"
          title={t.level.title}
          detail={level ? t.level.showOn : t.level.showOff}
          onPress={() => router.push('/nivel')}
        />
        <SettingRow
          icon="tape"
          title={t.bodyLog.title}
          detail={s?.bodyLog ? t.bodyLog.rowOn : t.bodyLog.rowOff}
          onPress={open('cuerpo')}
        />
        <SettingRow icon="bell" title={k.alerts.row} detail={k.alerts.detail} onPress={open('avisos')} />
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

      <SectionLabel>{k.theme.title}</SectionLabel>
      <ThemeSettings />

      <SectionLabel>{k.groups.calendar}</SectionLabel>
      <CalendarSettings />

      <SectionLabel>{t.calories.settings.group}</SectionLabel>
      <RowsCard>
        <SettingRow
          icon="calories"
          title={t.calories.settings.title}
          detail={calories ? t.calories.settings.on : t.calories.settings.off}
          on={calories}
          onPress={toggleCalories}
        />
      </RowsCard>

      <SectionLabel>{k.groups.machines3d}</SectionLabel>
      <Machine3DSettings />

      <SectionLabel>{k.groups.language}</SectionLabel>
      <LanguageSettings />

      <SectionLabel>{k.groups.backup}</SectionLabel>
      <BackupSection />

      <SectionLabel>{t.privacy.mine.group}</SectionLabel>
      <RowsCard>
        <SettingRow icon="lock" title={k.sections.datos} detail={t.privacy.mine.row} onPress={open('datos')} />
        <SettingRow
          icon="eye"
          title={t.privacy.policy.title}
          detail={t.privacy.mine.policyHint}
          onPress={() => router.push('/politica')}
        />
        <SettingRow
          icon="note"
          title={t.terms.title}
          detail={t.terms.row}
          onPress={() => router.push('/condiciones')}
        />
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
        minHeight: 150,
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: c.surface,
        justifyContent: 'space-between',
        gap: space.md,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Icon name={icon} size={36} />
      <View>
        <Txt variant="heading" style={{ fontSize: 19 }}>
          {title}
        </Txt>
        <Txt variant="small" muted numberOfLines={3}>
          {detail}
        </Txt>
      </View>
    </Pressable>
  );
}
