// En la hoja del ejercicio: qué peso sugiere la doble progresión y la fuerza estimada de la vez anterior.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Dict } from '@/i18n/es';
import { useT } from '@/i18n';
import type { Advice } from '@/domain/advice';
import { loadText } from '@/domain/logging';
import { bestEstimate, workingSets } from '@/domain/progression';
import { formatReps } from '@/domain/routine';
import { TIME_RAISE, formatSeconds, formatTimeRange } from '@/domain/timed';
import { toKg } from '@/domain/units';
import type { BodyScope } from '@/domain/records';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Txt } from '@/ui/primitives';
import { scopedText } from '@/ui/use-body-scope';

type SetLike = { weightKg: number; reps: number };

const inUnits =
  ({ unit, perDumbbell, bodyweight }: Advice, t: Dict) =>
  (kg: number) => {
    const s = t.session.suggest;
    return `${loadText(kg, unit, t)} ${unit}${perDumbbell ? s.perDumbbell : bodyweight ? s.added : ''}`;
  };

/** La sugerencia en palabras: qué hacer y por qué. */
export function adviceText(advice: Advice, t: Dict): { title: string; body: string } {
  const { suggestion, repsMin, repsMax, plannedSets, assisted, timed } = advice;
  /** Hasta dónde llegar: «12» o, por tiempo, «60 s». */
  const amount = (n: number) => (timed ? formatSeconds(n) : String(n));
  const s = t.session.suggest;
  const a = t.assisted.suggest;
  const w = inUnits(advice, t);
  let title: string;
  let body: string;
  switch (suggestion.kind) {
    case 'subir':
      title = (assisted ? a.less : s.up)(w(suggestion.weightKg));
      body = s.upWhy(amount(repsMax)) + (suggestion.expectedReps ? s.upExpect(suggestion.expectedReps) : '');
      break;
    case 'mas_tiempo':
      title = s.longer(formatTimeRange(suggestion.reps.min, suggestion.reps.max));
      body = s.upWhy(amount(repsMax));
      break;
    case 'bajar':
      title = (assisted ? a.more : s.down)(w(suggestion.weightKg));
      body = s.downWhy(amount(repsMin), w(suggestion.fromKg));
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
    case 'estancado': {
      const p = t.plateau;
      const { lowerKg, reps } = suggestion;
      title = p.title(suggestion.weeks);
      body =
        p.why(suggestion.sessions) +
        (lowerKg !== null
          ? (assisted ? p.tryHelp : p.tryLower)(w(lowerKg))
          : reps
            ? p.tryReps(formatReps(repsMin, repsMax), formatReps(reps.min, reps.max))
            : '');
      break;
    }
    case 'reinicio':
      title = (assisted ? a.more : t.plateau.start)(w(suggestion.weightKg));
      body = suggestion.fix === 'reps' ? t.plateau.startReps : assisted ? '' : t.plateau.startLower;
      break;
    default: {
      // Sin nada de peso todavía: «mantén 0 kg» no se entiende.
      const bare = !assisted && suggestion.weightKg === 0;
      const { increment, unit } = advice;
      title = bare ? s.keepBare : s.keep(w(suggestion.weightKg));
      body =
        bare && suggestion.why === 'en_rango'
          ? timed
            ? s.longerWhen(amount(repsMax), TIME_RAISE)
            : s.bareWhen(repsMax, `${loadText(toKg(increment, unit), unit, t)} ${unit}`)
          : suggestion.why === 'molestia'
            ? assisted
              ? a.discomfortKeep
              : t.discomfort.suggest.keep
            : suggestion.why === 'mas_cansado'
              ? s.keepTired
              : suggestion.why === 'mas_fresco'
                ? s.keepFresh
                : suggestion.why === 'maximo'
                  ? timed
                    ? s.keepMaxTime
                    : s.keepMax
                  : suggestion.why === 'sin_ayuda'
                    ? a.keepNone
                    : suggestion.why === 'bajo_una_vez'
                      ? (assisted ? a : s).keepOnce(amount(repsMin))
                      : suggestion.why === 'incompleta'
                        ? (assisted ? a : s).keepIncomplete(plannedSets, amount(repsMax))
                        : (assisted ? a : s).keepWhen(amount(repsMax));
    }
  }
  return { title, body };
}

/** Sección de la hoja: la sugerencia, su porqué y la fuerza estimada de la vez anterior. */
export function SuggestionSection({
  advice,
  previous,
  scope,
  applied,
  onUse,
  onLonger,
  children,
}: {
  advice: Advice;
  previous: SetLike[];
  scope: BodyScope;
  /** El peso sugerido ya está puesto en las series de hoy. */
  applied: boolean;
  onUse: () => void;
  /** Pasar hoy a aguantar más tiempo; sin esto, solo se dice. */
  onLonger?: (range: { repsMin: number; repsMax: number }) => void;
  /** Lo que se puede responder cuando está estancado. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const s = t.session.suggest;
  const { suggestion, assisted, timed, bodyweight, unit } = advice;
  const w = inUnits(advice, t);
  const { title, body } = adviceText(advice, t);
  const work = workingSets(previous, assisted);
  // Ni la ayuda ni el lastre solo dicen cuánta fuerza haces: falta contar tu cuerpo.
  const bodyKg = bodyweight ? bodyweight.kg : 0;
  const estimate =
    work && !assisted && !timed && bodyKg !== null
      ? bestEstimate(work.sets.map((x) => ({ weightKg: x.weightKg + bodyKg, reps: x.reps })))
      : null;

  return (
    <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.line }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="suggested" size={30} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt accessibilityRole="header" variant="heading">
            {title}
          </Txt>
          <Txt variant="small" muted>
            {body}
            {estimate !== null
              ? ` ${s.estimate(bodyweight ? scopedText(estimate, bodyKg, scope, unit, t) : w(estimate))}`
              : ''}
          </Txt>
        </View>
      </View>
      {suggestion.kind === 'mas_tiempo' ? (
        onLonger ? (
          <View style={{ marginTop: space.md }}>
            <Button
              kind="secondary"
              title={s.longerUse(formatTimeRange(suggestion.reps.min, suggestion.reps.max))}
              onPress={() => onLonger({ repsMin: suggestion.reps.min, repsMax: suggestion.reps.max })}
            />
          </View>
        ) : null
      ) : !applied && suggestion.kind !== 'mantener' && suggestion.kind !== 'estancado' ? (
        <View style={{ marginTop: space.md }}>
          <Button kind="secondary" title={s.use(w(suggestion.weightKg))} onPress={onUse} />
        </View>
      ) : null}
      {children}
    </View>
  );
}
