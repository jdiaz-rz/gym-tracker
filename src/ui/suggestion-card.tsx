// En la hoja del ejercicio: qué peso sugiere la doble progresión y la fuerza estimada de la vez anterior.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { loadText } from '@/domain/logging';
import { type Suggestion, bestEstimate, workingSets } from '@/domain/progression';
import type { BodyScope } from '@/domain/records';
import type { WeightUnit } from '@/domain/units';
import { space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { scopedText } from '@/ui/use-body-scope';

type SetLike = { weightKg: number; reps: number };

export function SuggestionCard({
  suggestion,
  previous,
  unit,
  repsMin,
  repsMax,
  plannedSets,
  perDumbbell,
  assisted,
  bodyweight,
  scope,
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
  /** Máquina asistida: la carga es ayuda, así que mejorar es bajarla. */
  assisted: boolean;
  /** La carga es lastre; `kg` es el peso del cuerpo que se le suma, o null si no se sabe. */
  bodyweight?: { kg: number | null };
  scope: BodyScope;
  /** El peso sugerido ya está puesto en las series de hoy. */
  applied: boolean;
  onUse: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const s = t.session.suggest;
  const a = t.assisted.suggest;
  const suffix = perDumbbell ? s.perDumbbell : bodyweight ? s.added : '';
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}${suffix}`;
  const work = workingSets(previous, assisted);
  // Ni la ayuda ni el lastre solo dicen cuánta fuerza haces: falta contar tu cuerpo.
  const bodyKg = bodyweight ? bodyweight.kg : 0;
  const estimate =
    work && !assisted && bodyKg !== null
      ? bestEstimate(work.sets.map((x) => ({ weightKg: x.weightKg + bodyKg, reps: x.reps })))
      : null;

  let title: string;
  let body: string;
  switch (suggestion.kind) {
    case 'subir':
      title = (assisted ? a.less : s.up)(w(suggestion.weightKg));
      body = s.upWhy(repsMax) + (suggestion.expectedReps ? s.upExpect(suggestion.expectedReps) : '');
      break;
    case 'bajar':
      title = (assisted ? a.more : s.down)(w(suggestion.weightKg));
      body = s.downWhy(repsMin, w(suggestion.fromKg));
      break;
    case 'descarga':
      title = s.deloadTitle(w(suggestion.weightKg));
      body = suggestion.lighter ? (assisted ? a.deloadLighter : s.deloadLighter) : s.deloadSame;
      break;
    case 'molestia':
      title = (assisted ? a.more : s.down)(w(suggestion.weightKg));
      body = assisted ? a.discomfort : t.discomfort.suggest.why;
      break;
    case 'tope':
      title = t.discomfort.suggest.cap(w(suggestion.weightKg));
      body = t.discomfort.suggest.capWhy;
      break;
    default:
      title = s.keep(w(suggestion.weightKg));
      body =
        suggestion.why === 'molestia'
          ? assisted
            ? a.discomfortKeep
            : t.discomfort.suggest.keep
          : suggestion.why === 'sin_ayuda'
            ? a.keepNone
            : suggestion.why === 'bajo_una_vez'
              ? (assisted ? a : s).keepOnce(repsMin)
              : suggestion.why === 'incompleta'
                ? (assisted ? a : s).keepIncomplete(plannedSets, repsMax)
                : (assisted ? a : s).keepWhen(repsMax);
  }

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.xs }}>
      <Txt variant="label" muted>
        {s.title}
      </Txt>
      <Txt style={{ fontWeight: '600' }}>{title}</Txt>
      <Txt variant="small" muted>
        {body}
      </Txt>
      {estimate !== null ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {s.estimate(bodyweight ? scopedText(estimate, bodyKg, scope, unit, t) : w(estimate))}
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
