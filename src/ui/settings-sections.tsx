// Los renglones de Ajustes que se abren ahí mismo: idioma, ejercicios en 3D y calendario; y el apartado de descanso.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { OPEN_3D_KEY, SHEET_3D_KEY } from '@/db/machine-3d';
import { getSetting, setSetting } from '@/db/settings';
import { formatClock, REST_STEP_SEC } from '@/domain/rest';
import { LANG_NAMES, type LangChoice, parseLangChoice, resolveLang, setLang, useT } from '@/i18n';
import { space } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Card, IconButton, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { useRestTimer } from '@/ui/rest-timer';
import { type Fold, FoldRow, SettingRow } from '@/ui/setting-rows';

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

export function LanguageSettings(fold: Fold) {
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
  const options = [
    { value: 'auto', label: t.settings.language.auto },
    { value: 'es', label: LANG_NAMES.es },
    { value: 'en', label: LANG_NAMES.en },
  ] as const;
  return (
    <FoldRow
      icon="language"
      title={t.settings.groups.language}
      value={options.find((o) => o.value === choice)?.label}
      {...fold}>
      <Segments options={options} value={choice} onChange={choose} />
      <Txt variant="small" muted style={{ marginTop: 10 }}>
        {t.settings.language.hint}
      </Txt>
    </FoldRow>
  );
}

/** Lo que va dentro de un renglón abierto, alineado con su título. */
const INSIDE = { marginLeft: 42 };

export function Machine3DSettings(fold: Fold) {
  const [open, toggleOpen] = useFlag(OPEN_3D_KEY);
  const [sheet, toggleSheet] = useFlag(SHEET_3D_KEY);
  const t = useT();
  const s = t.machine3d.settings;
  const { yes, some, no } = t.settings.state;
  return (
    <FoldRow
      icon="cube"
      title={t.settings.groups.machines3d}
      value={open && sheet ? yes : open || sheet ? some : no}
      {...fold}>
      <View style={INSIDE}>
        <SettingRow title={s.open} detail={open ? s.openHint : s.tapHint} on={open} onPress={toggleOpen} />
        <SettingRow title={s.sheet} detail={sheet ? s.sheetHint : s.tapHint} on={sheet} onPress={toggleSheet} />
        <Txt variant="small" muted style={{ marginTop: space.sm }}>
          {s.some}
        </Txt>
      </View>
    </FoldRow>
  );
}

export function CalendarSettings(fold: Fold) {
  const prefs = useCalendarPrefs();
  const k = useT().settings;
  const s = k.calendar;
  return (
    <FoldRow icon="week" title={k.groups.calendar} {...fold}>
      <View style={INSIDE}>
        <SettingRow
          title={s.simple}
          detail={prefs.simple ? s.simpleOn : s.simpleOff}
          on={prefs.simple}
          onPress={() => prefs.chooseSimple(!prefs.simple)}
        />
        <SettingRow
          title={s.small}
          detail={s.smallHint}
          on={prefs.dots}
          onPress={() => prefs.chooseDots(!prefs.dots)}
        />
      </View>
    </FoldRow>
  );
}

export function RestSettings() {
  const rest = useRestTimer();
  const t = useT();
  const r = t.settings.rest;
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
    </View>
  );
}
