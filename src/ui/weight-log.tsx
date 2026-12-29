// Ajustes > Perfil: anotar el peso de hoy, ver los anteriores y borrar uno.
import { useState } from 'react';
import { View } from 'react-native';

import { loadText, shortDate } from '@/domain/logging';
import type { BodyWeight } from '@/domain/profile';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { BigNumberField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Button, Card, SmallButton, Txt, IconButton } from '@/ui/primitives';
import { UnitSegments } from '@/ui/segments';

const SHOWN = 5;

export function WeightLog({
  unit,
  weights,
  today,
  text,
  notice,
  onText,
  onUnit,
  onSave,
  onRemove,
}: {
  unit: WeightUnit;
  /** Del más nuevo al más viejo. */
  weights: BodyWeight[];
  today: string;
  /** Lo que se está escribiendo. */
  text: string;
  notice: { text: string; bad?: boolean } | null;
  onText: (text: string) => void;
  onUnit: (unit: WeightUnit) => void;
  onSave: () => void;
  onRemove: (date: string) => Promise<void>;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.profile;
  const [all, setAll] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="bodyWeight" size={28} />
        <Txt variant="subheading" style={{ flex: 1 }}>
          {k.weight}
        </Txt>
        <UnitSegments value={unit} onChange={onUnit} />
      </View>
      <View>
        <Txt variant="small" muted>
          {k.weightToday(unit)}
        </Txt>
        <BigNumberField
          accessibilityLabel={k.weightToday(unit)}
          value={text}
          onChangeText={onText}
          onSubmitEditing={onSave}
          keyboardType="decimal-pad"
          placeholder={weights[0] ? loadText(weights[0].kg, unit, t) : '0'}
        />
      </View>
      <Button title={weights[0]?.date === today ? k.fixToday : k.save} disabled={!text.trim()} onPress={onSave} />
      {notice ? (
        <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: notice.bad ? c.warning : c.textMuted }}>
          {notice.text}
        </Txt>
      ) : null}
      {weights.length === 0 ? (
        <Txt variant="small" muted>
          {k.noWeights}
        </Txt>
      ) : (
        <View>
          {weights.slice(0, all ? undefined : SHOWN).map((e, i) => {
            const date = shortDate(e.date, t);
            return (
              <View key={e.date} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.border, gap: space.sm }}>
                <View style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Txt variant="subheading" style={{ minWidth: 76 }}>
                    {w(e.kg)}
                  </Txt>
                  <Txt variant="small" muted style={{ flex: 1 }}>
                    {/* El año solo si no es el de ahora: en un historial largo la fecha corta se repite. */}
                    {date}
                    {e.date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${e.date.slice(0, 4)}`}
                  </Txt>
                  {removing === e.date ? null : (
                    <View style={{ marginRight: -space.md }}>
                      <IconButton icon="trash" label={k.removeA11y(date)} onPress={() => setRemoving(e.date)} />
                    </View>
                  )}
                </View>
                {removing === e.date ? (
                  <View style={{ paddingBottom: space.md }}>
                    <Confirm
                      text={k.confirmRemove(w(e.kg), date)}
                      yes={k.yesRemove}
                      onYes={() => onRemove(e.date).then(() => setRemoving(null))}
                      onNo={() => setRemoving(null)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
          {weights.length > SHOWN ? (
            <View style={{ flexDirection: 'row', marginTop: space.sm }}>
              <SmallButton title={all ? k.seeLess : k.seeAll(weights.length)} onPress={() => setAll(!all)} />
            </View>
          ) : null}
        </View>
      )}
    </Card>
  );
}
