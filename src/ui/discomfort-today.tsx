// En Hoy: preguntar cada 7 días cómo sigue una molestia y mostrar las notas del profesional.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Body, checkDiscomfort, endDiscomfort } from '@/db/discomfort';
import { type Discomfort, needsCheck } from '@/domain/discomfort';
import { localDate } from '@/domain/logging';
import { space } from '@/theme';
import { LevelPicker } from '@/ui/discomfort-ui';
import { Card, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function DiscomfortToday({ body, onChanged }: { body: Body | null; onChanged: () => void }) {
  const t = useT();
  const k = t.discomfort.indication;
  if (!body) return null;
  const today = localDate(new Date());
  // De a una: con varias pendientes, la siguiente sale al responder.
  const due = body.discomforts.find((d) => needsCheck(d, today));
  const notes = body.indications.filter((i) => i.kind === 'nota');
  return (
    <>
      {due ? <CheckCard key={due.id} item={due} today={today} onChanged={onChanged} /> : null}
      {notes.length ? (
        <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.xs }}>
          <Txt variant="label" muted>
            {k.todayTitle}
          </Txt>
          {notes.map((i) => (
            <Txt key={i.id}>{i.text}</Txt>
          ))}
        </Card>
      ) : null}
    </>
  );
}

function CheckCard({ item, today, onChanged }: { item: Discomfort; today: string; onChanged: () => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.discomfort.check;
  const [asking, setAsking] = useState<number[] | null>(null);
  const answer = async (level: number) => {
    await checkDiscomfort(db, item.id, level, today);
    onChanged();
  };
  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.sm }}>
      <Txt variant="label" muted>
        {k.title}
      </Txt>
      <Txt style={{ fontWeight: '700' }}>{t.discomfort.part(item.part, item.side)}</Txt>
      <Txt variant="small" muted>
        {asking ? k.nowHow : k.was(item.level)}
      </Txt>
      {asking ? (
        <LevelPicker value={null} options={asking} onChange={answer} />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {item.level > 1 ? <SmallButton title={k.better} onPress={() => setAsking(range(1, item.level - 1))} /> : null}
          <SmallButton title={k.same} onPress={() => answer(item.level)} />
          {item.level < 10 ? (
            <SmallButton title={k.worse} onPress={() => setAsking(range(item.level + 1, 10))} />
          ) : null}
          <SmallButton title={k.over} onPress={() => endDiscomfort(db, item.id, today).then(onChanged)} />
        </View>
      )}
      {asking ? (
        <View style={{ flexDirection: 'row' }}>
          <SmallButton title={t.common.cancel} onPress={() => setAsking(null)} />
        </View>
      ) : null}
    </Card>
  );
}
