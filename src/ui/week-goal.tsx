// La meta de kilómetros de la semana: cuánto falta, y la ventana para ponerla, cambiarla o quitarla.
import { useState } from 'react';
import { View } from 'react-native';

import { parseLoad } from '@/domain/logging';
import type { PlanGoal } from '@/domain/outing-plan';
import { MAX_KM, distanceText } from '@/domain/outings';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BigStepField } from '@/ui/fields';
import { TextButton } from '@/ui/pieces';
import { Button, Chip, SmallButton, Txt } from '@/ui/primitives';
import { Window } from '@/ui/window';

export function WeekGoal({
  doneM,
  goalM,
  onSave,
}: {
  /** Metros de esta semana. */
  doneM: number;
  goalM: number | null;
  /** Con null se quita. */
  onSave: (meters: number | null) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.record.goal;
  const [open, setOpen] = useState(false);
  const goal = goalM === null ? '' : distanceText(goalM, t);
  return (
    <>
      {goalM === null ? (
        <Button kind="secondary" title={k.set} icon="goal" onPress={() => setOpen(true)} />
      ) : (
        <View style={{ paddingTop: space.lg, borderTopWidth: 1, borderTopColor: c.border, gap: 10 }}>
          <Bar part={doneM / goalM} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
            <Txt style={{ flexShrink: 1, fontWeight: '600' }}>
              {doneM >= goalM ? k.done(goal) : k.left(distanceText(goalM - doneM, t), goal)}
            </Txt>
            <SmallButton title={k.edit} label={k.change} icon="goal" onPress={() => setOpen(true)} />
          </View>
        </View>
      )}
      {open ? (
        <GoalWindow
          goalM={goalM}
          onClose={() => setOpen(false)}
          onSave={(m) => {
            setOpen(false);
            onSave(m);
          }}
        />
      ) : null}
    </>
  );
}

/** Cuánto va, de 0 a 1. */
export function Bar({ part }: { part: number }) {
  const c = useTheme();
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: c.border, overflow: 'hidden' }}>
      <View
        style={{
          width: `${Math.min(100, part * 100)}%`,
          height: '100%',
          borderRadius: 5,
          backgroundColor: c.accentBright,
        }}
      />
    </View>
  );
}

/** La meta que sale del plan de salidas: no se pone a mano. */
export function PlanGoalBar({ by, done, goal }: PlanGoal) {
  const c = useTheme();
  const t = useT();
  const k = t.plan.goal;
  const total = distanceText(goal, t);
  return (
    <View style={{ paddingTop: space.lg, borderTopWidth: 1, borderTopColor: c.border, gap: 10 }}>
      <Bar part={done / goal} />
      <Txt style={{ fontWeight: '600' }}>
        {by === 'salidas'
          ? k.count(done, goal)
          : done >= goal
            ? k.done(total)
            : k.left(distanceText(goal - done, t), total)}
      </Txt>
    </View>
  );
}

/** Metas a un toque, en kilómetros. */
const QUICK = [10, 15, 20, 30];

function GoalWindow({
  goalM,
  onClose,
  onSave,
}: {
  goalM: number | null;
  onClose: () => void;
  onSave: (meters: number | null) => void;
}) {
  const t = useT();
  const k = t.record.goal;
  const shown = (n: number) => String(n).replace('.', t.common.decimal);
  const [text, setText] = useState(() => (goalM === null ? '' : shown(goalM / 1000)));
  const km = parseLoad(text);
  const meters = km !== null && km > 0 && km <= MAX_KM ? Math.round(km * 1000) : null;
  return (
    <Window title={k.title} onClose={onClose}>
      <View style={{ marginTop: 14, gap: 14 }}>
        <View>
          <Txt variant="small" muted>
            {k.field}
          </Txt>
          <BigStepField
            value={text}
            onChangeText={setText}
            less={k.less}
            more={k.more}
            onStep={(sign) => setText(shown(Math.min(MAX_KM, Math.max(0, Math.round((km ?? 0) * 100) / 100 + sign))))}
            placeholder="0"
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
            accessibilityLabel={k.field}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {QUICK.map((n) => (
            <Chip key={n} label={`${n} km`} selected={km === n} onPress={() => setText(shown(n))} />
          ))}
        </View>
        {text.trim() !== '' && meters === null ? (
          <Txt variant="small" muted>
            {k.invalid}
          </Txt>
        ) : null}
        <View style={{ gap: space.sm }}>
          <Button title={t.common.save} disabled={meters === null} onPress={() => onSave(meters)} />
          {goalM === null ? null : <Button title={k.remove} kind="secondary" onPress={() => onSave(null)} />}
          <TextButton title={t.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}
