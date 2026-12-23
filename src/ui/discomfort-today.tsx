// En Hoy: preguntar cada 7 días cómo sigue una molestia y mostrar las notas del profesional.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Body, checkDiscomfort, endDiscomfort } from '@/db/discomfort';
import { type Discomfort, needsCheck } from '@/domain/discomfort';
import { space } from '@/theme';
import { LevelLine, LevelPicker } from '@/ui/discomfort-ui';
import { Icon } from '@/ui/icon';
import { LevelBar, TextButton } from '@/ui/pieces';
import { Card, Txt, SmallButton } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function DiscomfortToday({ body, onChanged }: { body: Body | null; onChanged: () => void }) {
  const t = useT();
  const k = t.discomfort.indication;
  const today = useToday();
  if (!body) return null;
  // De a una: con varias pendientes, la siguiente sale al responder.
  const due = body.discomforts.find((d) => needsCheck(d, today));
  const notes = body.indications.filter((i) => i.kind === 'nota');
  return (
    <>
      {due ? <CheckCard key={due.id} item={due} today={today} onChanged={onChanged} /> : null}
      {notes.length ? (
        <Card
          style={{
            marginTop: space.sm,
            paddingVertical: 18,
            paddingHorizontal: space.lg,
            flexDirection: 'row',
            gap: 14,
          }}>
          <Icon name="indication" size={28} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="small" muted>
              {k.todayTitle}
            </Txt>
            {notes.map((i) => (
              <Txt key={i.id} style={{ fontWeight: '600' }}>
                {i.text}
              </Txt>
            ))}
          </View>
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
    <Card style={{ marginTop: space.md, paddingVertical: 18, paddingHorizontal: space.lg }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="discomfort" size={28} />
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {k.title}
          </Txt>
          <LevelLine item={item} />
        </View>
      </View>
      <LevelBar level={item.level} style={{ marginTop: space.md, marginBottom: 6 }} />
      <Txt variant="small" muted style={{ marginBottom: 14 }}>
        {asking ? k.nowHow : k.was(item.level)}
      </Txt>
      {asking ? (
        <LevelPicker value={null} options={asking} onChange={answer} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {item.level > 1 ? (
            <SmallButton grow title={k.better} onPress={() => setAsking(range(1, item.level - 1))} />
          ) : null}
          <SmallButton grow title={k.same} onPress={() => answer(item.level)} />
          {item.level < 10 ? (
            <SmallButton grow title={k.worse} onPress={() => setAsking(range(item.level + 1, 10))} />
          ) : null}
          <SmallButton grow title={k.over} onPress={() => endDiscomfort(db, item.id, today).then(onChanged)} />
        </View>
      )}
      {asking ? (
        <View style={{ marginTop: space.xs, marginBottom: -space.sm }}>
          <TextButton small title={t.common.cancel} onPress={() => setAsking(null)} />
        </View>
      ) : null}
    </Card>
  );
}
