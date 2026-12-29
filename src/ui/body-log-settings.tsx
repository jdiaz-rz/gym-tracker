// El apartado «Medidas y fotos» de Ajustes: qué se guarda y dónde, activarlo, qué medir, apagarlo y borrarlo todo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { type BodyLog, acceptBodyLog, eraseBodyLog, getBodyLog, leaveBodyLog, setMeasureKinds } from '@/db/body-log';
import { setBirthDate } from '@/db/profile';
import { MEASURES, isAdult } from '@/domain/body-log';
import { localDate } from '@/domain/logging';
import { type DateText, NO_DATE, parseBirthDate } from '@/domain/profile';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { forgetSharedCopies } from '@/ui/backup-files';
import { BirthDateFields } from '@/ui/birth-date';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, Chip, SectionLabel, Txt } from '@/ui/primitives';
import { FoldRow } from '@/ui/rows';
import { RowsCard, SettingRow } from '@/ui/setting-rows';

export function BodyLogSettings() {
  const db = useSQLiteContext();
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
      <FoldRow icon="bodyWeight" title={k.what.title} detail={k.what.note}>
        {k.what.list.map((what) => (
          <View key={what} style={{ flexDirection: 'row', gap: space.sm }}>
            <Icon name="check" size={20} />
            <Txt style={{ flex: 1 }}>{what}</Txt>
          </View>
        ))}
        <Txt variant="small" muted>
          {k.what.text}
        </Txt>
      </FoldRow>
      <FoldRow icon="lock" title={k.where.title} detail={k.where.note(Platform.OS === 'web')}>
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

  if (!log.on)
    return (
      <View style={{ gap: space.md }}>
        <Txt muted>{k.intro}</Txt>
        {about}
        <Card style={{ padding: space.lg, gap: space.md }}>
          <Txt variant="subheading">{k.adults}</Txt>
          {isAdult(log.birthDate, today) ? null : (
            <>
              <Txt variant="small" muted>
                {k.birth}
              </Txt>
              <BirthDateFields
                value={birth}
                onChange={(v) => {
                  setBirth(v);
                  setProblem(null);
                }}
                onSubmit={accept}
              />
            </>
          )}
          {problem ? <Warning>{problem}</Warning> : null}
          <Button title={k.accept} onPress={accept} />
          <Txt variant="small" muted>
            {k.leaveAnytime}
          </Txt>
        </Card>
        {erased ? (
          <Txt muted accessibilityLiveRegion="polite">
            {k.erased}
          </Txt>
        ) : log.used ? (
          <Wide>{eraser}</Wide>
        ) : null}
      </View>
    );

  return (
    <View>
      <RowsCard>
        <SettingRow
          icon="bodyWeight"
          title={k.seeMeasures}
          detail={k.seeMeasuresHint}
          onPress={() => router.push('/medidas')}
        />
        <SettingRow icon="photo" title={k.seePhotos} detail={k.photosHint} onPress={() => router.push('/fotos')} />
      </RowsCard>
      <SectionLabel>{k.choose}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {MEASURES.map((m) => {
          const on = log.kinds.includes(m);
          return (
            <Chip
              key={m}
              label={k.kinds[m]}
              selected={on}
              onPress={async () => {
                await setMeasureKinds(db, on ? log.kinds.filter((x) => x !== m) : [...log.kinds, m]);
                await load();
              }}
            />
          );
        })}
      </View>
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
