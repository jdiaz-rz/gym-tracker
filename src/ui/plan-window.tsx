// La ventana para decir cómo es una salida planeada: el tipo y cuánto. Sirve para el plan y para cambiarla solo esta semana.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { OUTING_KINDS, type OutingKind, type PlanValues, amountOf, readAmount } from '@/domain/outing-plan';
import { parseLoad } from '@/domain/logging';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BigStepField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { KIND_ICON } from '@/ui/plan-kind';
import { Button, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { Window } from '@/ui/window';

type By = 'km' | 'min';
const STEP = { km: 1, min: 5 } as const;

export function PlanWindow({
  sport,
  title,
  aside,
  note,
  value,
  remove,
  onSave,
  onClose,
}: {
  sport: OutingSport;
  title: string;
  /** A la derecha del título: qué toca ese día en el gimnasio. */
  aside?: string;
  note?: string;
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
    <Window title={title} aside={aside} note={note} onClose={onClose}>
      <View style={{ marginTop: space.lg, gap: 18 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {OUTING_KINDS.map((x) => (
              <KindCard key={x} kind={x} selected={x === kind} onPress={() => setKind(x)} />
            ))}
          </View>
          {/* Con el alto de la más larga, para que nada salte al cambiar de tipo. */}
          <Txt variant="small" muted style={{ minHeight: 38 }}>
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

function KindCard({ kind, selected, onPress }: { kind: OutingKind; selected: boolean; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const ink = selected ? c.background : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 78,
        borderWidth: 1,
        borderColor: selected ? c.text : c.border,
        borderRadius: 16,
        backgroundColor: selected ? c.text : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Icon name={KIND_ICON[kind]} size={28} color={ink} />
      <Txt style={{ fontWeight: '600', color: ink }}>{t.plan.kinds[kind]}</Txt>
    </Pressable>
  );
}

const QUICK_MIN = [20, 30, 45, 60];
