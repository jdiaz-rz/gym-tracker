// Una medida del cuerpo con su línea en el tiempo; la que se toca se puede corregir o borrar.
import { useState } from 'react';
import { View } from 'react-native';

import { type Measure, changeText, cmNumber, parseCm } from '@/domain/body-log';
import { shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { ZoneContext, space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { BigNumberField } from '@/ui/fields';
import { LineChart } from '@/ui/line-chart';
import { TextButton, Warning } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { Window } from '@/ui/window';

export function MeasureCard({
  name,
  list,
  onFix,
  onRemove,
}: {
  name: string;
  /** De la más antigua a la más nueva; al menos una. */
  list: Measure[];
  onFix: (date: string, cm: number) => Promise<void>;
  onRemove: (date: string) => Promise<void>;
}) {
  const t = useT();
  const k = t.bodyLog;
  const [selected, setSelected] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const pick = Math.min(selected ?? list.length - 1, list.length - 1);
  const now = list[pick];
  const value = (cm: number) => `${cmNumber(cm, t)} cm`;
  const date = shortDate(now.date, t);
  const typed = text === null ? null : parseCm(text);
  const fix = async () => {
    if (typed === null) return;
    await onFix(now.date, typed);
    setText(null);
  };
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View>
        <Txt variant="subheading">{name}</Txt>
        <Txt variant="number" style={{ fontSize: 34, lineHeight: 41 }}>
          {value(now.cm)}
        </Txt>
        <Txt variant="small" muted>
          {date}
        </Txt>
        {pick > 0 ? (
          <Txt style={{ marginTop: space.xs }}>
            {k.since(changeText(list[0].cm, now.cm, t), shortDate(list[0].date, t))}
          </Txt>
        ) : null}
      </View>
      {list.length > 1 ? (
        <LineChart
          points={list.map((m) => ({ value: m.cm, label: shortDate(m.date, t) }))}
          selected={pick}
          onSelect={(i) => {
            setSelected(i);
            setAsking(false);
          }}
          format={value}
          label={name}
        />
      ) : null}
      {asking ? (
        <Confirm
          text={k.removeAsk(value(now.cm), date)}
          yes={k.removeYes}
          onYes={async () => {
            await onRemove(now.date);
            setAsking(false);
            setSelected(null);
          }}
          onNo={() => setAsking(false)}
        />
      ) : (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.xl }}>
          <TextButton title={k.fix} onPress={() => setText(cmNumber(now.cm, t))} />
          <TextButton title={k.remove} onPress={() => setAsking(true)} />
        </View>
      )}
      {text !== null ? (
        <Window title={k.fixTitle(name, date)} onClose={() => setText(null)}>
          <View style={{ gap: space.md }}>
            <BigNumberField
              accessibilityLabel={k.field(name)}
              value={text}
              onChangeText={setText}
              onSubmitEditing={fix}
              keyboardType="decimal-pad"
              autoFocus
            />
            {text.trim() && typed === null ? <Warning>{k.invalid(name.toLowerCase())}</Warning> : null}
            <ZoneContext value="panel">
              <Button title={t.common.save} disabled={typed === null} onPress={fix} />
              <Button kind="secondary" title={t.common.cancel} onPress={() => setText(null)} />
            </ZoneContext>
          </View>
        </Window>
      ) : null}
    </Card>
  );
}
