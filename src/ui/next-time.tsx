// Lo que toca la próxima vez con un ejercicio, en su Progreso; si está estancado, qué probar.
import { View } from 'react-native';

import type { Advice } from '@/domain/advice';
import type { Variant } from '@/domain/catalog';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { PlateauActions, plateauPlan } from '@/ui/plateau';
import { Card, Txt } from '@/ui/primitives';
import { adviceText } from '@/ui/suggestion-card';

export function NextTime({
  advice,
  variant,
  slot,
  onPlateau,
}: {
  advice: Advice;
  variant: Variant;
  /** Dónde está en la rutina. */
  slot: { dayId: string; exId: string } | null;
  /** Se respondió al aviso de estancado. */
  onPlateau: () => void;
}) {
  const t = useT();
  const plan = plateauPlan(advice, t);
  const { title, body } = plan ?? adviceText(advice, t);
  return (
    <Card style={{ marginTop: space.sm, padding: space.lg }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        {plan ? null : <Icon name="suggested" size={30} />}
        <View style={{ flex: 1, gap: 3 }}>
          {plan ? null : (
            <Txt variant="small" muted>
              {t.progress.exercise.nextTime}
            </Txt>
          )}
          <Txt accessibilityRole="header" variant="heading">
            {title}
          </Txt>
          {body ? (
            <Txt variant="small" muted>
              {body}
            </Txt>
          ) : null}
        </View>
      </View>
      <PlateauActions
        advice={advice}
        variantId={variant.id}
        maxLoad={variant.maxLoad}
        slot={slot}
        onChanged={() => onPlateau()}
      />
    </Card>
  );
}
