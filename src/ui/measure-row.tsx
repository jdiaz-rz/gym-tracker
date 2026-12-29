// Una medida del cuerpo: cuánto cambió y, al abrirla, su línea en el tiempo. La fecha que se toca se corrige o se borra.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { type Measure, changeText, cmNumber, parseCm, shortDay } from '@/domain/body-log';
import { useT } from '@/i18n';
import { ZoneContext, space } from '@/theme';
import { Amount } from '@/ui/amount';
import { Confirm } from '@/ui/confirm';
import { BigNumberField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { MeasureChart, Spark } from '@/ui/measure-chart';
import { Warning } from '@/ui/pieces';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';
import { Window } from '@/ui/window';

export function MeasureRow({
  name,
  list,
  open,
  onToggle,
  onFix,
  onRemove,
}: {
  name: string;
  /** De la más antigua a la más nueva; al menos una. */
  list: Measure[];
  open: boolean;
  onToggle: () => void;
  onFix: (date: string, cm: number) => Promise<void>;
  onRemove: (date: string) => Promise<void>;
}) {
  const t = useT();
  const today = useToday();
  const k = t.bodyLog;
  const [selected, setSelected] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const last = list[list.length - 1];
  const pick = Math.min(selected ?? list.length - 1, list.length - 1);
  const now = list[pick];
  const value = `${cmNumber(now.cm, t)} cm`;
  const date = shortDay(now.date, today, t);
  const typed = text === null ? null : parseCm(text);
  const fix = async () => {
    if (typed === null) return;
    await onFix(now.date, typed);
    setText(null);
  };
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => ({
          minHeight: 84,
          paddingVertical: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          opacity: pressed ? 0.6 : 1,
        })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="subheading">{name}</Txt>
          <Txt variant="small" muted>
            {list.length > 1
              ? k.since(changeText(list[0].cm, last.cm, t), shortDay(list[0].date, today, t))
              : shortDay(last.date, today, t)}
          </Txt>
        </View>
        {!open && list.length > 1 ? <Spark list={list} /> : null}
        <Amount text={`${cmNumber(last.cm, t)} cm`} size={24} unitSize={14} strong />
        <Icon name={open ? 'up' : 'expand'} size={18} />
      </Pressable>
      {open ? (
        <View style={{ paddingBottom: 14, gap: 10 }}>
          {list.length > 1 ? (
            <MeasureChart
              name={name}
              list={list}
              selected={pick}
              onSelect={(i) => {
                setSelected(i);
                setAsking(false);
              }}
            />
          ) : null}
          {asking ? (
            <Confirm
              text={k.removeAsk(value, date)}
              yes={k.removeYes}
              onYes={async () => {
                await onRemove(now.date);
                setAsking(false);
                setSelected(null);
              }}
              onNo={() => setAsking(false)}
            />
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm }}>
              <IconButton
                icon="edit"
                label={k.fixOf(value, date)}
                filled
                onPress={() => setText(cmNumber(now.cm, t))}
              />
              <IconButton icon="trash" label={k.removeOf(value, date)} filled onPress={() => setAsking(true)} />
            </View>
          )}
        </View>
      ) : null}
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
    </View>
  );
}
