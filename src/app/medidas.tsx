// Medidas del cuerpo: anotar las de hoy y ver cómo ha cambiado cada una. Se activan en Ajustes.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { type BodyLog, deleteMeasure, getBodyLog, listMeasures, logMeasures } from '@/db/body-log';
import { MEASURES, type MeasureKind, type Measures, cmNumber, parseCm } from '@/domain/body-log';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyLogOff } from '@/ui/body-log-card';
import { ShortField } from '@/ui/fields';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { MeasureCard } from '@/ui/measure-card';
import { TextButton, Warning, Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';

type Texts = Partial<Record<MeasureKind, string>>;
const openSettings = () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'cuerpo' } });

export default function MeasuresScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.bodyLog;
  const today = useToday();
  const [data, setData] = useState<{ log: BodyLog; all: Measures } | null>(null);
  const [text, setText] = useState<Texts>({});
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);

  const load = useCallback(
    () => Promise.all([getBodyLog(db, today), listMeasures(db)]).then(([log, all]) => ({ log, all })),
    [db, today],
  );
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [load]),
  );
  const kinds = data?.log.kinds ?? [];
  const filled = kinds.filter((m) => text[m]?.trim());
  const wrong = filled.filter((m) => parseCm(text[m]!) === null);
  const problem = wrong.length ? k.invalid(t.allSports.joined(wrong.map((m) => k.kinds[m].toLowerCase()))) : null;
  const guard = useLeaveGuard(filled.length > 0);

  if (!data) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { log, all } = data;
  const save = async () => {
    if (problem) return setNotice({ text: problem, bad: true });
    await logMeasures(
      db,
      today,
      filled.map((kind) => ({ kind, cm: parseCm(text[kind]!)! })),
    );
    setText({});
    setNotice({ text: k.saved });
    setData(await load());
  };
  // Las que dejó de medir también se ven: su historial no se pierde.
  const withData = [...kinds, ...MEASURES.filter((m) => !kinds.includes(m))].filter((m) => all[m].length);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.measures}</ScreenTitle>
      <LeaveDialog
        visible={guard.asking}
        problem={problem}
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
        <>
          {kinds.length ? (
            <>
              <SectionLabel>{k.log}</SectionLabel>
              <Card style={{ padding: space.lg, gap: space.md }}>
                <Txt variant="small" muted>
                  {k.logHint}
                </Txt>
                {kinds.map((m) => (
                  <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <Txt variant="subheading" style={{ flex: 1 }}>
                      {k.kinds[m]}
                    </Txt>
                    <ShortField
                      accessibilityLabel={k.field(k.kinds[m])}
                      value={text[m] ?? ''}
                      onChangeText={(v) => {
                        setText({ ...text, [m]: v });
                        setNotice(null);
                      }}
                      keyboardType="decimal-pad"
                      placeholder={all[m].length ? cmNumber(all[m].at(-1)!.cm, t) : '0'}
                      style={{ width: 104 }}
                    />
                    <Txt muted>cm</Txt>
                  </View>
                ))}
                <Button title={k.save} disabled={!filled.length} onPress={save} />
                {notice?.bad ? <Warning>{notice.text}</Warning> : null}
                {notice && !notice.bad ? (
                  <Txt variant="small" muted accessibilityLiveRegion="polite">
                    {notice.text}
                  </Txt>
                ) : null}
              </Card>
              <TextButton title={k.changeKinds} onPress={openSettings} />
            </>
          ) : (
            <View style={{ marginTop: space.lg, gap: space.md }}>
              <Txt muted>{k.noKinds}</Txt>
              <Wide>
                <Button title={k.chooseKinds} onPress={openSettings} />
              </Wide>
            </View>
          )}
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {withData.map((m) => (
              <MeasureCard
                key={m}
                name={k.kinds[m]}
                list={all[m]}
                onFix={async (date, cm) => {
                  await logMeasures(db, date, [{ kind: m, cm }]);
                  setData(await load());
                }}
                onRemove={async (date) => {
                  await deleteMeasure(db, m, date);
                  setData(await load());
                }}
              />
            ))}
            {kinds.length && !withData.length ? <Txt muted>{k.noMeasures}</Txt> : null}
          </View>
        </>
      )}
    </ScrollView>
  );
}
