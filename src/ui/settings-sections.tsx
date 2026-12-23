// Los grupos de Ajustes que se cambian en la misma pantalla: idioma, máquinas en 3D y calendario; y el apartado de
// descanso y avisos.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { OPEN_3D_KEY, SHEET_3D_KEY } from '@/db/machine-3d';
import { getSetting, setSetting } from '@/db/settings';
import { formatClock, REST_STEP_SEC } from '@/domain/rest';
import { LANG_NAMES, type LangChoice, parseLangChoice, resolveLang, setLang, useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Button, Card, IconButton, SectionLabel, Segments, Txt } from '@/ui/primitives';
import { testRestAlert } from '@/ui/rest-alerts';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

/** Un ajuste de sí/no guardado en la tabla de ajustes ('0' = no; cualquier otro valor o nada = sí). */
export function useFlag(key: string): [boolean, () => void] {
  const db = useSQLiteContext();
  const [value, setValue] = useState(true);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, key).then((v) => setValue(v !== '0'));
    }, [db, key]),
  );
  const toggle = () => {
    setValue(!value);
    setSetting(db, key, value ? '0' : '1');
  };
  return [value, toggle];
}

export function LanguageSettings() {
  const db = useSQLiteContext();
  const t = useT();
  const [choice, setChoice] = useState<LangChoice | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'language').then((v) => setChoice(parseLangChoice(v)));
    }, [db]),
  );
  const choose = (v: LangChoice) => {
    setChoice(v);
    setSetting(db, 'language', v);
    setLang(resolveLang(v));
  };
  return (
    <Card style={{ padding: 10 }}>
      <Segments
        options={[
          { value: 'auto', label: t.settings.language.auto },
          { value: 'es', label: LANG_NAMES.es },
          { value: 'en', label: LANG_NAMES.en },
        ]}
        value={choice}
        onChange={choose}
      />
      <Txt variant="small" muted style={{ paddingHorizontal: space.xs, paddingTop: space.md, paddingBottom: 6 }}>
        {t.settings.language.hint}
      </Txt>
    </Card>
  );
}

export function Machine3DSettings() {
  const [open, toggleOpen] = useFlag(OPEN_3D_KEY);
  const [sheet, toggleSheet] = useFlag(SHEET_3D_KEY);
  const s = useT().machine3d.settings;
  return (
    <View>
      <RowsCard>
        <SettingRow title={s.open} detail={open ? s.openHint : s.tapHint} on={open} onPress={toggleOpen} />
        <SettingRow title={s.sheet} detail={sheet ? s.sheetHint : s.tapHint} on={sheet} onPress={toggleSheet} />
      </RowsCard>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {s.some}
      </Txt>
    </View>
  );
}

export function CalendarSettings() {
  const prefs = useCalendarPrefs();
  const s = useT().settings.calendar;
  return (
    <RowsCard>
      <SettingRow
        title={s.simple}
        detail={prefs.simple ? s.simpleOn : s.simpleOff}
        on={prefs.simple}
        onPress={() => prefs.chooseSimple(!prefs.simple)}
      />
      <SettingRow title={s.small} detail={s.smallHint} on={prefs.dots} onPress={() => prefs.chooseDots(!prefs.dots)} />
    </RowsCard>
  );
}

export function RestSettings() {
  const rest = useRestTimer();
  const t = useT();
  const r = t.settings.rest;
  const a = t.settings.alerts;
  return (
    <View style={{ gap: space.sm }}>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="subheading">{r.normal}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton
            big
            filled
            icon="remove"
            label={r.less}
            onPress={() => rest.setNormal(rest.normal - REST_STEP_SEC)}
          />
          <Txt variant="number" style={{ fontSize: 60, lineHeight: 64 }} accessibilityLiveRegion="polite">
            {formatClock(rest.normal)}
          </Txt>
          <IconButton
            big
            filled
            icon="add"
            label={r.more}
            onPress={() => rest.setNormal(rest.normal + REST_STEP_SEC)}
          />
        </View>
        <Txt variant="small" muted>
          {r.normalHint}
        </Txt>
      </Card>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="subheading">{r.when}</Txt>
        <Segments
          options={[
            { value: 'auto', label: r.auto },
            { value: 'manual', label: r.manual },
          ]}
          value={rest.autostart ? 'auto' : 'manual'}
          onChange={(v) => rest.setAutostart(v === 'auto')}
        />
        <Txt variant="small" muted>
          {rest.autostart ? r.autoHint : r.manualHint}
        </Txt>
      </Card>
      <Txt variant="small" muted style={{ marginTop: 6 }}>
        {r.perExercise}
      </Txt>
      <SectionLabel>{a.title}</SectionLabel>
      <RowsCard>
        <SettingRow icon="vibration" title={a.short} detail={a.shortHint} />
        <SettingRow icon="vibration" title={a.long} detail={a.longHint} />
        <SettingRow icon="bell" title={a.notice} detail={a.noticeHint} />
      </RowsCard>
      <AlertTest />
    </View>
  );
}

function AlertTest() {
  const c = useTheme();
  const [test, setTest] = useState<'idle' | 'sent' | 'denied'>('idle');
  const a = useT().settings.alerts;
  if (Platform.OS === 'web')
    return (
      <Txt variant="small" style={{ marginTop: 6, color: c.warning }}>
        {a.web}
      </Txt>
    );
  return (
    <View style={{ gap: space.md, marginHorizontal: -space.md }}>
      <Button
        kind="secondary"
        icon="bell"
        title={a.test}
        onPress={async () => setTest((await testRestAlert()) ? 'sent' : 'denied')}
      />
      <View style={{ marginHorizontal: space.md, gap: space.sm }}>
        {test === 'idle' ? null : (
          <Txt variant="small" style={{ color: test === 'denied' ? c.warning : c.text }}>
            {test === 'denied' ? a.denied : a.sent}
          </Txt>
        )}
        <Txt variant="small" muted>
          {a.screenOn}
        </Txt>
      </View>
    </View>
  );
}
