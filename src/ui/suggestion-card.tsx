// En la hoja del ejercicio: qué peso sugiere la doble progresión y la fuerza estimada de la vez anterior.
import { View } from 'react-native';

import { useT } from '@/i18n';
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
  const t = useT();
  const s = t.session.suggest;
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}${perDumbbell ? s.perDumbbell : ''}`;
  const work = workingSets(previous);
  const estimate = work ? bestEstimate(work.sets) : null;

  let title: string;
  let body: string;
  switch (suggestion.kind) {
    case 'subir':
      title = s.up(w(suggestion.weightKg));
      body = s.upWhy(repsMax) + (suggestion.expectedReps ? s.upExpect(suggestion.expectedReps) : '');
      break;
    case 'bajar':
      title = s.down(w(suggestion.weightKg));
      body = s.downWhy(repsMin, w(suggestion.fromKg));
      break;
    case 'descarga':
      title = s.deloadTitle(w(suggestion.weightKg));
      body = suggestion.lighter ? s.deloadLighter : s.deloadSame;
      break;
    case 'molestia':
      title = s.down(w(suggestion.weightKg));
      body = t.discomfort.suggest.why;
      break;
    case 'tope':
      title = t.discomfort.suggest.cap(w(suggestion.weightKg));
      body = t.discomfort.suggest.capWhy;
      break;
    default:
      title = s.keep(w(suggestion.weightKg));
      body =
        suggestion.why === 'molestia'
          ? t.discomfort.suggest.keep
          : suggestion.why === 'bajo_una_vez'
            ? s.keepOnce(repsMin)
            : suggestion.why === 'incompleta'
              ? s.keepIncomplete(plannedSets, repsMax)
              : s.keepWhen(repsMax);
  }

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.xs }}>
      <Txt variant="label" muted>
        {s.title}
      </Txt>
      <Txt style={{ fontWeight: '700' }}>{title}</Txt>
      <Txt variant="small" muted>
        {body}
      </Txt>
      {estimate !== null ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {s.estimate(w(estimate))}
        </Txt>
      ) : null}
      {!applied && suggestion.kind !== 'mantener' ? (
        <View style={{ marginTop: space.sm }}>
          <Button kind="secondary" title={s.use(w(suggestion.weightKg))} onPress={onUse} />
        </View>
      ) : null}
    </Card>
  );
}
