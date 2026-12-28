// En Hoy: preguntar cada 7 días cómo sigue una molestia y mostrar las notas del profesional.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Body, checkDiscomfort, endDiscomfort } from '@/db/discomfort';
import { type Discomfort, needsCheck } from '@/domain/discomfort';
import { LevelPicker } from '@/ui/discomfort-ui';
import { Notice, NoticeText } from '@/ui/notices';
import { LevelBar, TextButton } from '@/ui/pieces';
import { SmallButton } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function DiscomfortToday({
  body,
  notes: withNotes,
  onChanged,
}: {
  body: Body | null;
  /** También las notas del profesional. */
  notes?: boolean;
  onChanged: () => void;
}) {
  const t = useT();
  const k = t.discomfort.indication;
  const today = useToday();
  if (!body) return null;
  // De a una: con varias pendientes, la siguiente sale al responder.
  const due = body.discomforts.find((d) => needsCheck(d, today));
  const notes = withNotes ? body.indications.filter((i) => i.kind === 'nota') : [];
  return (
    <>
      {due ? <CheckCard key={due.id} item={due} today={today} onChanged={onChanged} /> : null}
      {notes.length ? (
        <Notice id="nota" icon="indication" title={notes.map((i) => i.text).join('\n')} detail={k.todayTitle} />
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
    <Notice
      id="molestia"
      icon="discomfort"
      title={k.of(t.discomfort.part(item.part, item.side))}
      detail={k.was(item.level)}>
      <LevelBar level={item.level} />
      {asking ? <NoticeText>{k.nowHow}</NoticeText> : null}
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
      {asking ? <TextButton small title={t.common.cancel} onPress={() => setAsking(null)} /> : null}
    </Notice>
  );
}
