// Medidas del cuerpo: anotar las de hoy y ver cómo ha cambiado cada una. Se activan en Ajustes.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { type BodyLog, deleteMeasure, getBodyLog, listMeasures, logMeasures } from '@/db/body-log';
import { MEASURES, type MeasureKind, type Measures, cmNumber, parseCm } from '@/domain/body-log';
import { fullDayMonth } from '@/domain/logging';
import { daysBetween } from '@/domain/records';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyLogOff } from '@/ui/body-log-card';
import { DoneCard } from '@/ui/done-card';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { MeasureForm, type MeasureTexts } from '@/ui/measure-form';
import { MeasureRow } from '@/ui/measure-row';
import { Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

const openSettings = () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'cuerpo' } });
type Loaded = { log: BodyLog; all: Measures };
/** Lo que había hoy antes de guardar, para deshacer; null: no había. */
type Before = { kind: MeasureKind; cm: number | null }[];

export default function MeasuresScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.bodyLog;
  const today = useToday();
  const [data, setData] = useState<Loaded | null>(null);
  /** Lo escrito mientras se anotan las de hoy; null: cerrado. */
  const [text, setText] = useState<MeasureTexts | null>(null);
  const [touched, setTouched] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<Before | null>(null);
  /** La que está abierta; sin tocar nada, la primera. */
  const [open, setOpen] = useState<MeasureKind | 'ninguna' | null>(null);

  const load = useCallback(
    () => Promise.all([getBodyLog(db, today), listMeasures(db)]).then(([log, all]) => ({ log, all })),
    [db, today],
  );
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load()
        .then((d) => alive && setData(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [load, fail]),
  );
  const kinds = data?.log.kinds ?? [];
  const filled = kinds.filter((m) => text?.[m]?.trim());
  const wrong = filled.filter((m) => parseCm(text![m]!) === null);
  const invalid = wrong.length ? k.invalid(t.allSports.joined(wrong.map((m) => k.kinds[m].toLowerCase()))) : null;
  const guard = useLeaveGuard(touched && filled.length > 0);

  if (!data) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { log, all } = data;
  const close = () => {
    setText(null);
    setTouched(false);
    setProblem(null);
  };
  const start = () => {
    setText(Object.fromEntries(kinds.flatMap((m) => (all[m].length ? [[m, cmNumber(all[m].at(-1)!.cm, t)]] : []))));
    setDone(null);
  };
  const save = async () => {
    if (invalid) return setProblem(invalid);
    const before = filled.map((kind) => ({ kind, cm: all[kind].find((m) => m.date === today)?.cm ?? null }));
    await logMeasures(
      db,
      today,
      filled.map((kind) => ({ kind, cm: parseCm(text![kind]!)! })),
    );
    close();
    setDone(before);
    setData(await load());
  };
  const undo = async (before: Before) => {
    for (const { kind, cm } of before) {
      if (cm === null) await deleteMeasure(db, kind, today);
      else await logMeasures(db, today, [{ kind, cm }]);
    }
    setDone(null);
    setData(await load());
  };
  // Las que dejó de medir también se ven: su historial no se pierde.
  const withData = [...kinds, ...MEASURES.filter((m) => !kinds.includes(m))].filter((m) => all[m].length);
  const last = kinds
    .flatMap((m) => all[m].slice(-1).map((x) => x.date))
    .sort()
    .at(-1);
  const shown = open ?? withData[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.measures}</ScreenTitle>
      <LeaveDialog
        visible={guard.asking}
        problem={invalid}
        onSave={async () => {
          await save();
          guard.leave(() => {});
        }}
        onDiscard={() => guard.leave(() => {})}
        onStay={guard.stay}
      />
      {!log.on ? (
        <BodyLogOff />
      ) : (
        <View style={{ marginTop: 18, gap: space.sm }}>
          {!kinds.length ? (
            <View style={{ gap: space.md }}>
              <Txt muted>{k.noKinds}</Txt>
              <Wide>
                <Button title={k.chooseKinds} onPress={openSettings} />
              </Wide>
            </View>
          ) : text ? (
            <MeasureForm
              kinds={kinds}
              all={all}
              text={text}
              onChange={(next) => {
                setText(next);
                setTouched(true);
                setProblem(null);
              }}
              problem={problem}
              onSave={save}
              onCancel={close}
            />
          ) : done ? (
            <DoneCard title={k.saved} note={fullDayMonth(today, today, t)} onUndo={() => undo(done)} />
          ) : (
            <Card style={{ padding: space.lg, gap: 14 }}>
              <Txt variant="subheading">{last ? k.lastTime(t.common.ago(daysBetween(last, today))) : k.firstTime}</Txt>
              <Button icon="edit" title={k.logToday} onPress={start} />
            </Card>
          )}
          {withData.length ? (
            <Card style={{ paddingHorizontal: space.lg }}>
              {withData.map((m, i) => (
                <View key={m} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
                  <MeasureRow
                    name={k.kinds[m]}
                    list={all[m]}
                    open={m === shown}
                    onToggle={() => setOpen(m === shown ? 'ninguna' : m)}
                    onFix={async (date, cm) => {
                      await logMeasures(db, date, [{ kind: m, cm }]);
                      setData(await load());
                    }}
                    onRemove={async (date) => {
                      await deleteMeasure(db, m, date);
                      setData(await load());
                    }}
                  />
                </View>
              ))}
            </Card>
          ) : null}
          <RowsCard>
            <SettingRow icon="photo" title={k.seePhotos} detail={k.photosHint} onPress={() => router.push('/fotos')} />
          </RowsCard>
        </View>
      )}
    </ScrollView>
  );
}
