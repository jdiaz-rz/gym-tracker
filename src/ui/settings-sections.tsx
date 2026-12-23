// Las pantallas de cada apartado de Ajustes: idioma, descanso, sugerencia de peso, cambios de hoy, calendario y avisos.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import { REST_STEP_SEC } from '@/domain/rest';
import { formatRest } from '@/domain/routine';
import { LANG_NAMES, type Lang, type LangChoice, parseLangChoice, resolveLang, setLang, useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Button, Card, Chip, Txt } from '@/ui/primitives';
import { OPEN_3D_KEY, SHEET_3D_KEY } from '@/db/machine-3d';
import { testRestAlert } from '@/ui/rest-alerts';
import { useRestTimer } from '@/ui/rest-timer';
import { Stepper } from '@/ui/today-editor';

/** Un ajuste de sí/no guardado en la tabla de ajustes ('0' = no; cualquier otro valor o nada = sí). */
function useFlag(key: string): [boolean | null, (value: boolean) => void] {
  const db = useSQLiteContext();
  const [value, setValue] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, key).then((v) => setValue(v !== '0'));
    }, [db, key]),
  );
  const choose = (v: boolean) => {
    setValue(v);
    setSetting(db, key, v ? '1' : '0');
  };
  return [value, choose];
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
  const fixed: Lang[] = ['es', 'en'];
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip
          label={t.settings.language.auto(LANG_NAMES[resolveLang('auto')])}
          selected={choice === 'auto'}
          onPress={() => choose('auto')}
        />
        {fixed.map((l) => (
          <Chip key={l} label={LANG_NAMES[l]} selected={choice === l} onPress={() => choose(l)} />
        ))}
      </View>
      <Txt variant="small" muted>
        {t.settings.language.hint}
      </Txt>
    </Card>
  );
}

export function RestSettings() {
  const rest = useRestTimer();
  const t = useT();
  const r = t.settings.rest;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Stepper
        label={r.normal}
        value={formatRest(rest.normal, t)}
        onMinus={() => rest.setNormal(rest.normal - REST_STEP_SEC)}
        onPlus={() => rest.setNormal(rest.normal + REST_STEP_SEC)}
      />
      <Txt variant="small" muted>
        {r.normalHint}
      </Txt>
      <Txt style={{ fontWeight: '600' }}>{r.when}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={r.auto} selected={rest.autostart} onPress={() => rest.setAutostart(true)} />
        <Chip label={r.manual} selected={!rest.autostart} onPress={() => rest.setAutostart(false)} />
      </View>
      <Txt variant="small" muted>
        {rest.autostart ? r.autoHint : r.manualHint}
      </Txt>
      <Txt variant="small" muted>
        {r.perExercise}
      </Txt>
    </Card>
  );
}

export function SuggestSettings() {
  const [prefill, choose] = useFlag('suggest_prefill');
  const s = useT().settings.suggest;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '600' }}>{s.title}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.prefill} selected={prefill === true} onPress={() => choose(true)} />
        <Chip label={s.tip} selected={prefill === false} onPress={() => choose(false)} />
      </View>
      <Txt variant="small" muted>
        {prefill === false ? s.tipHint : s.prefillHint}
      </Txt>
    </Card>
  );
}

export function Machine3DSettings() {
  const c = useTheme();
  const [open, choose] = useFlag(OPEN_3D_KEY);
  const [sheet, chooseSheet] = useFlag(SHEET_3D_KEY);
  const s = useT().machine3d.settings;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '600' }}>{s.title}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.open} selected={open === true} onPress={() => choose(true)} />
        <Chip label={s.tap} selected={open === false} onPress={() => choose(false)} />
      </View>
      <Txt variant="small" muted>
        {open === false ? s.tapHint : s.openHint}
      </Txt>
      <Txt style={{ fontWeight: '600', marginTop: space.sm }}>{s.sheetTitle}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.sheetOpen} selected={sheet === true} onPress={() => chooseSheet(true)} />
        <Chip label={s.tap} selected={sheet === false} onPress={() => chooseSheet(false)} />
      </View>
      <Txt variant="small" muted>
        {sheet === false ? s.sheetTapHint : s.sheetHint}
      </Txt>
      <Txt variant="small" style={{ color: c.textFaint }}>
        {s.some}
      </Txt>
    </Card>
  );
}

export function TodaySettings() {
  const [ask, choose] = useFlag('today_changes_ask');
  const s = useT().settings.today;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '600' }}>{s.title}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.ask} selected={ask === true} onPress={() => choose(true)} />
        <Chip label={s.only} selected={ask === false} onPress={() => choose(false)} />
      </View>
      <Txt variant="small" muted>
        {ask === false ? s.onlyHint : s.askHint}
      </Txt>
    </Card>
  );
}

export function AlertSettings() {
  const c = useTheme();
  const [test, setTest] = useState<'idle' | 'sent' | 'denied'>('idle');
  const a = useT().settings.alerts;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt muted>{a.intro}</Txt>
      {Platform.OS === 'web' ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {a.web}
        </Txt>
      ) : (
        <>
          <Button
            kind="secondary"
            title={a.test}
            onPress={async () => setTest((await testRestAlert()) ? 'sent' : 'denied')}
          />
          {test === 'sent' ? (
            <Txt variant="small" muted>
              {a.sent}
            </Txt>
          ) : test === 'denied' ? (
            <Txt variant="small" style={{ color: c.warning }}>
              {a.denied}
            </Txt>
          ) : null}
          <Txt variant="small" muted>
            {a.screenOn}
          </Txt>
        </>
      )}
    </Card>
  );
}

export function CalendarSettings() {
  const prefs = useCalendarPrefs();
  const s = useT().settings.calendar;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '600' }}>{s.colors}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.all} selected={!prefs.simple} onPress={() => prefs.chooseSimple(false)} />
        <Chip label={s.simple} selected={prefs.simple} onPress={() => prefs.chooseSimple(true)} />
      </View>
      <Txt variant="small" muted>
        {prefs.simple ? s.simpleHint : s.allHint}
      </Txt>
      <Txt style={{ fontWeight: '600' }}>{s.month}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label={s.big} selected={!prefs.dots} onPress={() => prefs.chooseDots(false)} />
        <Chip label={s.small} selected={prefs.dots} onPress={() => prefs.chooseDots(true)} />
      </View>
      <Txt variant="small" muted>
        {s.monthHint}
      </Txt>
    </Card>
  );
}
