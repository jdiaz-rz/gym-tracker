// La ventana para decir cómo es una salida planeada: el tipo y cuánto. Sirve para el plan y para cambiarla solo esta semana.
import { useState } from 'react';
import { View } from 'react-native';

import { OUTING_KINDS, type PlanValues, amountOf, readAmount } from '@/domain/outing-plan';
import { parseLoad } from '@/domain/logging';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { BigStepField } from '@/ui/fields';
import { TextButton } from '@/ui/pieces';
import { Button, Chip, Segments, Txt } from '@/ui/primitives';
import { Window } from '@/ui/window';

type By = 'km' | 'min';
const STEP = { km: 1, min: 5 } as const;

export function PlanWindow({
  sport,
  title,
  note,
  value,
  remove,
  onSave,
  onClose,
}: {
  sport: OutingSport;
  title: string;
  note: string;
  /** Null: una nueva. */
  value: PlanValues | null;
  /** El botón de quitarla o de volver al plan. */
  remove?: { title: string; onPress: () => void };
  onSave: (values: PlanValues) => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.plan;
  const shown = (n: number) => String(n).replace('.', t.common.decimal);
  const [kind, setKind] = useState(value?.kind ?? 'suave');
  const [by, setBy] = useState<By>(!sport.distance || value?.distanceM === null ? 'min' : 'km');
  // Cada medida guarda lo suyo: pasar de una a otra no borra lo escrito.
  const [text, setText] = useState(() => ({
    km: value && value.distanceM !== null ? shown(value.distanceM / 1000) : '',
    min: value && value.distanceM === null ? shown(Math.round(amountOf(value) / 60)) : '',
  }));
  const amount = readAmount(text[by], by);
  const write = (n: number) => setText((x) => ({ ...x, [by]: shown(n) }));
  const now = parseLoad(text[by]);
  return (
    <Window title={title} onClose={onClose}>
      <View style={{ marginTop: space.xs, gap: 18 }}>
        <Txt variant="small" muted>
          {note}
        </Txt>
        <View style={{ gap: space.sm }}>
          <Segments
            options={OUTING_KINDS.map((x) => ({ value: x, label: k.kinds[x] }))}
            value={kind}
            onChange={setKind}
          />
          <Txt variant="small" muted>
            {k.kindNotes[kind]}
          </Txt>
        </View>
        <View style={{ gap: space.md }}>
          {sport.distance ? (
            <Segments
              options={(['km', 'min'] as const).map((x) => ({ value: x, label: k.form.by[x] }))}
              value={by}
              onChange={setBy}
            />
          ) : null}
          <BigStepField
            key={by}
            value={text[by]}
            onChangeText={(x) => setText((before) => ({ ...before, [by]: x }))}
            less={k.form.less[by]}
            more={k.form.more[by]}
            onStep={(sign) => write(Math.max(0, Math.round(((now ?? 0) + sign * STEP[by]) * 100) / 100))}
            placeholder="0"
            keyboardType={by === 'km' ? 'decimal-pad' : 'number-pad'}
            returnKeyType="done"
            selectTextOnFocus
            maxLength={by === 'km' ? 6 : 4}
            accessibilityLabel={k.form.by[by]}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {(by === 'km' ? sport.planKm : QUICK_MIN).map((n) => (
              <Chip key={n} label={`${n} ${by}`} selected={now === n} onPress={() => write(n)} />
            ))}
          </View>
          {text[by].trim() !== '' && !amount ? (
            <Txt variant="small" muted>
              {k.form.invalid[by]}
            </Txt>
          ) : null}
        </View>
        <View style={{ gap: space.sm }}>
          <Button title={t.common.save} disabled={!amount} onPress={() => amount && onSave({ kind, ...amount })} />
          {remove ? <Button title={remove.title} kind="secondary" onPress={remove.onPress} /> : null}
          <TextButton title={t.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}

const QUICK_MIN = [20, 30, 45, 60];
