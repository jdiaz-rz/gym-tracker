// En la hoja del ejercicio: qué peso sugiere la doble progresión y la fuerza estimada de la vez anterior.
import { View } from 'react-native';

import { loadText } from '@/domain/logging';
import { type Suggestion, bestEstimate, workingSets } from '@/domain/progression';
import type { WeightUnit } from '@/domain/units';
import { space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';

type SetLike = { weightKg: number; reps: number };

export function SuggestionCard({
  suggestion,
  previous,
  unit,
  repsMin,
  repsMax,
  plannedSets,
  perDumbbell,
  applied,
  onUse,
}: {
  suggestion: Suggestion;
  previous: SetLike[];
  unit: WeightUnit;
  repsMin: number;
  repsMax: number;
  plannedSets: number;
  /** La carga es de una mancuerna (par). */
  perDumbbell: boolean;
  /** El peso sugerido ya está puesto en las series de hoy. */
  applied: boolean;
  onUse: () => void;
}) {
  const c = useTheme();
  const w = (kg: number) => `${loadText(kg, unit)} ${unit}${perDumbbell ? ' por mancuerna' : ''}`;
  const work = workingSets(previous);
  const estimate = work ? bestEstimate(work.sets) : null;

  let title: string;
  let body: string;
  switch (suggestion.kind) {
    case 'subir':
      title = `Sube a ${w(suggestion.weightKg)}`;
      body =
        `La vez anterior llegaste a ${repsMax} o más en todas las series.` +
        (suggestion.expectedReps ? ` Con el peso nuevo deberías lograr unas ${suggestion.expectedReps}.` : '');
      break;
    case 'bajar':
      title = `Baja a ${w(suggestion.weightKg)}`;
      body = `Dos veces seguidas alguna serie quedó por debajo de ${repsMin} con ${w(suggestion.fromKg)}.`;
      break;
    default:
      title = `Mantén ${w(suggestion.weightKg)}`;
      body =
        suggestion.why === 'bajo_una_vez'
          ? `La vez anterior alguna serie quedó por debajo de ${repsMin}. Si se repite, te sugeriré bajar.`
          : suggestion.why === 'incompleta'
            ? `Para subir, haz las ${plannedSets} series llegando a ${repsMax}.`
            : `Cuando llegues a ${repsMax} en todas las series, toca subir.`;
  }

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.xs }}>
      <Txt variant="label" muted>
        Sugerencia
      </Txt>
      <Txt style={{ fontWeight: '700' }}>{title}</Txt>
      <Txt variant="small" muted>
        {body}
      </Txt>
      {estimate !== null ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          Fuerza estimada la vez anterior: {w(estimate)}
        </Txt>
      ) : null}
      {!applied && suggestion.kind !== 'mantener' ? (
        <View style={{ marginTop: space.sm }}>
          <Button kind="secondary" title={`Usar ${w(suggestion.weightKg)}`} onPress={onUse} />
        </View>
      ) : null}
    </Card>
  );
}
