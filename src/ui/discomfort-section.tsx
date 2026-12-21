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
import { type Discomfort, type Indication, indicationActive, seeProfessional } from '@/domain/discomfort';
import { localDate, shortDate } from '@/domain/logging';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { indicationText } from '@/ui/discomfort-ui';
import { Card, SectionLabel, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

type Data = { all: Discomfort[]; indications: Indication[]; body: Body };

export function DiscomfortSection() {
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
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [load]),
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
    <View style={{ gap: space.md }}>
      <Txt variant="small" muted>
        {s.intro}
      </Txt>

      <SectionLabel>{s.active}</SectionLabel>
      {active.length === 0 ? <Txt muted>{s.noActive}</Txt> : null}
      {active.map((d) => {
        const pro = seeProfessional(d, today);
        return (
          <Card key={d.id} style={{ padding: space.lg, gap: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Txt style={{ fontWeight: '700', flex: 1 }}>{k.part(d.part, d.side)}</Txt>
              <Txt style={{ fontWeight: '700' }}>{k.level(d.level)}</Txt>
            </View>
            <Txt variant="small" muted>
              {s.since(shortDate(d.since, t))} · {s.affects(warnings(d.id))}
            </Txt>
            {d.note ? <Txt variant="small">{d.note}</Txt> : null}
            {pro ? (
              <Txt variant="small" style={{ color: c.warning }}>
                {k.seePro[pro]}
              </Txt>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <SmallButton
                title={s.edit}
                onPress={() => router.push({ pathname: '/molestia', params: { id: d.id } })}
              />
              <SmallButton title={s.over} onPress={() => act(() => endDiscomfort(db, d.id, today))} />
            </View>
          </Card>
        );
      })}
      <View style={{ flexDirection: 'row' }}>
        <SmallButton title={s.add} onPress={() => router.push('/molestia')} />
      </View>

      <SectionLabel>{k.indication.title}</SectionLabel>
      {data.indications.length === 0 ? (
        <Txt variant="small" muted>
          {k.indication.none}
        </Txt>
      ) : null}
      {data.indications.map((i) => {
        const on = indicationActive(i, today);
        return (
          <Card key={i.id} style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: '700', color: on ? c.text : c.textMuted }}>{indicationText(i, t)}</Txt>
              <Txt variant="small" muted>
                {i.until === null
                  ? k.indication.forever
                  : on
                    ? k.indication.untilDate(shortDate(i.until, t))
                    : k.indication.expired(shortDate(i.until, t))}
              </Txt>
            </View>
            <SmallButton title={k.indication.remove} onPress={() => act(() => deleteIndication(db, i.id))} />
          </Card>
        );
      })}
      <View style={{ flexDirection: 'row' }}>
        <SmallButton title={k.indication.add} onPress={() => router.push('/indicacion')} />
      </View>

      <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.xs, borderColor: c.warning }}>
        <Txt style={{ fontWeight: '700', color: c.warning }}>{s.urgentTitle}</Txt>
        <Txt variant="small">{s.urgent}</Txt>
      </Card>

      {past.length ? (
        <View style={{ flexDirection: 'row' }}>
          <SmallButton
            title={showPast ? s.hideHistory : s.history(past.length)}
            onPress={() => setShowPast(!showPast)}
          />
        </View>
      ) : null}
      {showPast
        ? past.map((d) => (
            <Card key={d.id} style={{ padding: space.lg, gap: space.sm }}>
              <Txt style={{ fontWeight: '700' }}>{k.part(d.part, d.side)}</Txt>
              <Txt variant="small" muted>
                {s.from(shortDate(d.since, t), shortDate(d.ended!, t))}
              </Txt>
              {removing === d.id ? (
                <Confirm
                  text={s.confirmRemove}
                  yes={s.yesRemove}
                  onYes={() => act(() => deleteDiscomfort(db, d.id)).then(() => setRemoving(null))}
                  onNo={() => setRemoving(null)}
                />
              ) : (
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <SmallButton title={s.again} onPress={() => act(() => endDiscomfort(db, d.id, null))} />
                  <SmallButton title={s.remove} onPress={() => setRemoving(d.id)} />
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
          yes={s.yesDeleteAll}
          onYes={() => act(() => deleteAllDiscomforts(db)).then(() => setWiping(false))}
          onNo={() => setWiping(false)}
        />
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <SmallButton title={s.deleteAll} onPress={() => setWiping(true)} />
        </View>
      )}
    </View>
  );
}
