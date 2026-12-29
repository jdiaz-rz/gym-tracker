// El apartado «Medidas y fotos» de Ajustes: qué se guarda y dónde, activarlo, qué medir, apagarlo y borrarlo todo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { type BodyLog, acceptBodyLog, eraseBodyLog, getBodyLog, leaveBodyLog, setMeasureKinds } from '@/db/body-log';
import { setBirthDate } from '@/db/profile';
import { MEASURES, isAdult } from '@/domain/body-log';
import { fullDayMonth, localDate } from '@/domain/logging';
import { type DateText, NO_DATE, parseBirthDate } from '@/domain/profile';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { forgetSharedCopies } from '@/ui/backup-files';
import { BirthDateFields } from '@/ui/birth-date';
import { Confirm } from '@/ui/confirm';
import { Icon, type IconName } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, SectionLabel, Txt } from '@/ui/primitives';
import { FoldRow } from '@/ui/rows';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { TapeBody } from '@/ui/tape-body';

export function BodyLogSettings() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.bodyLog;
  const today = localDate(new Date());
  const [log, setLog] = useState<BodyLog | null>(null);
  const [birth, setBirth] = useState<DateText>(NO_DATE);
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState<'apagar' | 'borrar' | null>(null);
  const [erased, setErased] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getBodyLog(db, today).then((next) => alive && setLog(next));
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  if (!log) return null;
  const load = async () => setLog(await getBodyLog(db, today));

  const accept = async () => {
    if (!isAdult(log.birthDate, today)) {
      const read = parseBirthDate(birth, today);
      if ('problem' in read) return setProblem(read.problem === 'minor' ? k.birthMinor : t.profile.dateInvalid);
      await setBirthDate(db, read.date);
    }
    await acceptBodyLog(db, new Date().toISOString());
    setProblem(null);
    setErased(false);
    await load();
  };
  const leave = async () => {
    await leaveBodyLog(db, new Date().toISOString());
    setAsking(null);
    await load();
  };
  const erase = async () => {
    await eraseBodyLog(db, new Date().toISOString());
    forgetSharedCopies();
    setAsking(null);
    setErased(true);
    await load();
  };

  const about = (
    <RowsCard>
      <FoldRow icon="note" title={k.what.title} detail={k.what.note}>
        {k.what.list.map((what) => (
          <View key={what} style={{ flexDirection: 'row', gap: space.sm }}>
            <Icon name="check" size={20} />
            <Txt style={{ flex: 1 }}>{what}</Txt>
          </View>
        ))}
        {[k.where.measures, k.where.photos, k.where.lost, k.where.lock].map((text) => (
          <Txt key={text} variant="small" muted>
            {text}
          </Txt>
        ))}
      </FoldRow>
    </RowsCard>
  );
  // También con todo apagado: lo guardado sigue ahí hasta que se borre.
  const eraser =
    asking === 'borrar' ? (
      <Confirm
        loose
        text={k.eraseAsk}
        loses={k.eraseLoses}
        keeps={k.eraseKeeps}
        note={k.eraseNote}
        yes={k.eraseYes}
        onYes={erase}
        onNo={() => setAsking(null)}
      />
    ) : (
      <Button kind="secondary" icon="trash" title={k.erase} onPress={() => setAsking('borrar')} />
    );

  if (!log.on) {
    const adult = isAdult(log.birthDate, today);
    return (
      <View style={{ gap: space.sm }}>
        <Txt style={{ marginBottom: space.sm, color: c.textSoft }}>{k.intro}</Txt>
        <RowsCard>
          <Reason icon="lock" {...k.reasons.lock} />
          <Reason icon="phone" title={k.reasons.here.title(Platform.OS === 'web')} text={k.reasons.here.text} />
          <Reason icon="copy" {...k.reasons.backup} />
        </RowsCard>
        {about}
        <Card style={{ padding: space.lg, gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Txt variant="subheading">{k.adults}</Txt>
            <Txt variant="small" muted>
              {adult ? k.bornOn(fullDayMonth(log.birthDate!, today, t)) : k.birth}
            </Txt>
          </View>
          {adult ? null : (
            <BirthDateFields
              value={birth}
              onChange={(v) => {
                setBirth(v);
                setProblem(null);
              }}
              onSubmit={accept}
            />
          )}
          {problem ? <Warning>{problem}</Warning> : null}
          <Button title={k.accept} onPress={accept} />
        </Card>
        <Txt variant="small" muted style={{ marginTop: space.sm }}>
          {k.leaveAnytime}
        </Txt>
        {erased ? (
          <Txt muted accessibilityLiveRegion="polite">
            {k.erased}
          </Txt>
        ) : log.used ? (
          <Wide>{eraser}</Wide>
        ) : null}
      </View>
    );
  }

  return (
    <View>
      <RowsCard>
        <SettingRow
          icon="tape"
          title={k.seeMeasures}
          detail={k.seeMeasuresHint}
          onPress={() => router.push('/medidas')}
        />
        <SettingRow icon="photo" title={k.seePhotos} detail={k.photosHint} onPress={() => router.push('/fotos')} />
      </RowsCard>
      <SectionLabel>{k.choose}</SectionLabel>
      <Card
        style={{
          paddingVertical: 18,
          paddingHorizontal: space.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
        }}>
        <TapeBody kinds={log.kinds} />
        <View style={{ flex: 1, gap: 6 }}>
          {MEASURES.map((m) => {
            const on = log.kinds.includes(m);
            return (
              <Pressable
                key={m}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={k.kinds[m]}
                onPress={async () => {
                  const kinds = MEASURES.filter((x) => (x === m ? !on : log.kinds.includes(x)));
                  setLog({ ...log, kinds });
                  await setMeasureKinds(db, kinds);
                }}
                style={({ pressed }) => ({
                  minHeight: 50,
                  paddingHorizontal: 14,
                  borderRadius: radius.md,
                  backgroundColor: on ? c.text : c.surfaceRaised,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: pressed ? 0.75 : 1,
                })}>
                <Txt style={{ fontSize: 16, fontWeight: '600', color: on ? c.background : c.text }}>{k.kinds[m]}</Txt>
                {on ? <Icon name="check" size={18} color={c.background} mono /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.md, marginBottom: space.xl }}>
        {k.chooseHint}
      </Txt>
      {about}
      <Wide style={{ marginTop: space.md, gap: space.sm }}>
        {asking === 'apagar' ? (
          <Confirm
            loose
            text={k.leaveAsk}
            keeps={k.leaveKeeps}
            yes={k.leaveYes}
            onYes={leave}
            onNo={() => setAsking(null)}
          />
        ) : (
          <Button kind="secondary" title={k.leave} onPress={() => setAsking('apagar')} />
        )}
        {eraser}
      </Wide>
    </View>
  );
}

/** Por qué se puede confiar: un dibujo, la frase y lo que quiere decir. */
function Reason({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: space.lg, flexDirection: 'row', gap: space.lg }}>
      <Icon name={icon} size={28} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {text}
        </Txt>
      </View>
    </View>
  );
}
