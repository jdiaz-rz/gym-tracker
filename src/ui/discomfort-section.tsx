// Ajustes > Molestias: las activas, lo que dijo un profesional, las que ya pasaron y borrar todo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import {
  type Body,
  deleteAllDiscomforts,
  deleteDiscomfort,
  deleteIndication,
  endDiscomfort,
  listDiscomforts,
  listIndications,
  loadBody,
} from '@/db/discomfort';
import { MUSCLES } from '@/domain/anatomy';
import { jointSpots } from '@/domain/body-spots';
import { type Discomfort, type Indication, indicationActive, seeProfessional } from '@/domain/discomfort';
import { localDate, shortDate } from '@/domain/logging';
import { space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { Confirm } from '@/ui/confirm';
import { useFigureSex } from '@/ui/current-figure';
import { LevelLine, indicationText } from '@/ui/discomfort-ui';
import { Icon } from '@/ui/icon';
import { LevelBar, Wide } from '@/ui/pieces';
import { Button, Card, Txt, SmallButton } from '@/ui/primitives';
import { useFail } from '@/ui/use-fail';

type Data = { all: Discomfort[]; indications: Indication[]; body: Body };

/** «Cuándo no esperar» llama la atención igual en los dos temas. */
const URGENT = { back: '#D9A441', ink: '#0A0A0A' };

export function DiscomfortSection() {
  const sex = useFigureSex();
  const c = useTheme();
  const t = useT();
  const k = t.discomfort;
  const s = k.section;
  const db = useSQLiteContext();
  const [data, setData] = useState<Data | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [wiping, setWiping] = useState(false);
  const today = localDate(new Date());

  const load = useCallback(
    () =>
      Promise.all([listDiscomforts(db), listIndications(db), loadBody(db, localDate(new Date()))]).then(
        ([all, indications, body]) => ({ all, indications, body }),
      ),
    [db],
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
  if (!data) return null;

  const act = async (fn: () => Promise<void>) => {
    await fn();
    setData(await load());
  };
  const active = data.all.filter((d) => d.ended === null);
  const past = data.all.filter((d) => d.ended !== null);
  const warnings = (id: string) =>
    Object.values(data.body.flags).filter((f) => f.discomforts.some((d) => d.id === id)).length;

  return (
    <View style={{ gap: space.sm }}>
      <Txt muted style={{ marginBottom: space.md }}>
        {s.intro}
      </Txt>

      <Card style={{ padding: space.lg, gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <Txt variant="subheading">{s.active}</Txt>
            <Txt muted>{active.length ? s.count(active.length) : s.noActive}</Txt>
          </View>
          <BodyPair
            lit={new Set(MUSCLES.filter((m) => active.some((d) => d.part === m)))}
            spots={active.flatMap((d) => jointSpots(d.part, d.side, sex))}
            width={54}
            gap={space.sm}
          />
        </View>
        {active.map((d) => {
          const pro = seeProfessional(d, today);
          return (
            <View
              key={d.id}
              style={{ paddingTop: space.lg, borderTopWidth: 1, borderTopColor: c.border, gap: space.sm }}>
              <LevelLine item={d} />
              <LevelBar level={d.level} style={{ marginVertical: 2 }} />
              <Txt variant="small" muted>
                {s.since(shortDate(d.since, t))}. {s.affects(warnings(d.id))}.
              </Txt>
              {d.note ? <Txt>{d.note}</Txt> : null}
              {pro ? (
                <Txt variant="small" style={{ color: c.warning }}>
                  {k.seePro[pro]}
                </Txt>
              ) : null}
              <View style={{ marginTop: 6, flexDirection: 'row', gap: space.sm }}>
                <SmallButton
                  grow
                  title={s.edit}
                  icon="edit"
                  onPress={() => router.push({ pathname: '/molestia', params: { id: d.id } })}
                />
                <SmallButton
                  grow
                  title={s.over}
                  icon="check"
                  onPress={() => act(() => endDiscomfort(db, d.id, today))}
                />
              </View>
            </View>
          );
        })}
        <Button title={s.add} icon="add" onPress={() => router.push('/molestia')} />
      </Card>

      <Card style={{ padding: space.lg, gap: space.lg }}>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Icon name="indication" size={28} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Txt variant="subheading">{k.indication.title}</Txt>
            <Txt muted>{k.indication.none}</Txt>
          </View>
        </View>
        {data.indications.map((i) => {
          const on = indicationActive(i, today);
          return (
            <View
              key={i.id}
              style={{
                paddingTop: space.lg,
                borderTopWidth: 1,
                borderTopColor: c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
              }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt style={{ fontWeight: '600', color: on ? c.text : c.textMuted }}>{indicationText(i, t)}</Txt>
                <Txt variant="small" muted>
                  {i.until === null
                    ? k.indication.forever
                    : on
                      ? k.indication.untilDate(shortDate(i.until, t))
                      : k.indication.expired(shortDate(i.until, t))}
                </Txt>
              </View>
              <SmallButton title={k.indication.remove} onPress={() => act(() => deleteIndication(db, i.id))} />
            </View>
          );
        })}
        <Button kind="secondary" title={k.indication.add} icon="add" onPress={() => router.push('/indicacion')} />
      </Card>

      <Card style={{ padding: space.lg, backgroundColor: URGENT.back, flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={28} color={URGENT.ink} mono />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="subheading" style={{ fontSize: 19, lineHeight: 24, color: URGENT.ink }}>
            {s.urgentTitle}
          </Txt>
          <Txt style={{ color: URGENT.ink, fontWeight: '500' }}>{s.urgent}</Txt>
          <Txt style={{ color: URGENT.ink, fontWeight: '700' }}>{s.emergency}</Txt>
        </View>
      </Card>

      {past.length ? (
        <Wide>
          <Button
            kind="secondary"
            title={showPast ? s.hideHistory : s.history(past.length)}
            onPress={() => setShowPast(!showPast)}
          />
        </Wide>
      ) : null}
      {showPast
        ? past.map((d) => (
            <Card key={d.id} style={{ padding: space.lg, gap: space.xs }}>
              <Txt variant="subheading">{k.part(d.part, d.side)}</Txt>
              <Txt variant="small" muted>
                {s.from(shortDate(d.since, t), shortDate(d.ended!, t))}
              </Txt>
              {removing === d.id ? (
                <View style={{ marginTop: space.sm }}>
                  <Confirm
                    text={s.confirmRemove}
                    note={s.removeNote}
                    yes={s.yesRemove}
                    onYes={() => act(() => deleteDiscomfort(db, d.id)).then(() => setRemoving(null))}
                    onNo={() => setRemoving(null)}
                  />
                </View>
              ) : (
                <View style={{ marginTop: space.sm, flexDirection: 'row', gap: space.sm }}>
                  <SmallButton grow title={s.again} onPress={() => act(() => endDiscomfort(db, d.id, null))} />
                  <SmallButton grow icon="trash" title={s.remove} onPress={() => setRemoving(d.id)} />
                </View>
              )}
            </Card>
          ))
        : null}

      <Txt variant="small" muted style={{ marginTop: space.lg }}>
        {s.privacy}
      </Txt>
      {data.all.length + data.indications.length === 0 ? null : wiping ? (
        <Confirm
          text={s.confirmDeleteAll}
          loses={s.losesAll}
          note={s.deleteAllNote}
          yes={s.yesDeleteAll}
          onYes={() => act(() => deleteAllDiscomforts(db)).then(() => setWiping(false))}
          onNo={() => setWiping(false)}
        />
      ) : (
        <Wide style={{ marginTop: space.sm }}>
          <Button kind="secondary" icon="trash" title={s.deleteAll} onPress={() => setWiping(true)} />
        </Wide>
      )}
    </View>
  );
}
