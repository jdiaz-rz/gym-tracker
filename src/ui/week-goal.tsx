// La meta de kilómetros de la semana: cuánto falta, y la ventana para ponerla, cambiarla o quitarla.
import { useState } from 'react';
import { View } from 'react-native';

import { parseLoad } from '@/domain/logging';
import { MAX_KM, distanceText } from '@/domain/outings';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BigNumberField } from '@/ui/fields';
import { TextButton } from '@/ui/pieces';
import { Button, SmallButton, Txt } from '@/ui/primitives';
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
    <View style={{ gap: space.md }}>
      {goalM === null ? null : (
        <View style={{ gap: space.sm }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: c.border, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.min(100, (doneM / goalM) * 100)}%`,
                height: '100%',
                borderRadius: 5,
                backgroundColor: c.accentBright,
              }}
            />
          </View>
          <Txt style={{ fontWeight: '600' }}>
            {doneM >= goalM ? k.done(goal) : k.left(distanceText(goalM - doneM, t), goal)}
          </Txt>
        </View>
      )}
      <SmallButton title={goalM === null ? k.set : k.change} icon="goal" onPress={() => setOpen(true)} />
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
    </View>
  );
}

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
  const [text, setText] = useState(() => (goalM === null ? '' : String(goalM / 1000).replace('.', t.common.decimal)));
  const km = parseLoad(text);
  const meters = km !== null && km > 0 && km <= MAX_KM ? Math.round(km * 1000) : null;
  return (
    <Window title={k.title} onClose={onClose}>
      <View style={{ marginTop: space.md, gap: space.md }}>
        <Txt muted>{k.field}</Txt>
        <BigNumberField
          value={text}
          onChangeText={setText}
          placeholder="0"
          autoFocus
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={6}
          accessibilityLabel={k.field}
        />
        {text.trim() !== '' && meters === null ? (
          <Txt variant="small" muted>
            {k.invalid}
          </Txt>
        ) : null}
        <Button title={t.common.save} disabled={meters === null} onPress={() => onSave(meters)} />
        {goalM === null ? null : <Button title={k.remove} kind="filled" onPress={() => onSave(null)} />}
        <TextButton title={t.common.cancel} onPress={onClose} />
      </View>
    </Window>
  );
}
