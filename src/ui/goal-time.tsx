// Una meta de tiempo: cuánto se quiere aguantar y, si el ejercicio lleva peso, con cuánto.
import { View } from 'react-native';

import type { Variant } from '@/domain/catalog';
import { loadText, parseLoad, stepText } from '@/domain/logging';
import type { HistSet } from '@/domain/records';
import { formatClock } from '@/domain/rest';
import { TIME_STEP, formatSeconds, holdText, parseHold, stepHold } from '@/domain/timed';
import { fromKg, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { BigStepField } from '@/ui/fields';
import { Warning } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';

/** Lo que se propone con el primer + si todavía no hay series. */
const FIRST_TIME = 60;

/** Lo escrito, en segundos y kg; null mientras no se entienda. Sin peso escrito vale cualquiera. */
export function readTimeGoal(time: string, load: string, unit: Variant['unit']): { sec: number; kg: number } | null {
  const sec = parseHold(time);
  const weight = load.trim() ? parseLoad(load) : 0;
  return sec === null || weight === null ? null : { sec, kg: toKg(weight, unit) };
}

export function GoalTime({
  variant,
  sets,
  time,
  load,
  withLoad,
  onTime,
  onLoad,
}: {
  variant: Variant;
  sets: HistSet[];
  time: string;
  load: string;
  /** Se usa con peso: se pregunta con cuánto. */
  withLoad: boolean;
  onTime: (text: string) => void;
  onLoad: (text: string) => void;
}) {
  const t = useT();
  const k = t.progress.goal;
  const { unit, increment } = variant;
  const goal = readTimeGoal(time, load, unit);
  const kg = goal?.kg ?? 0;
  const enough = sets.filter((s) => s.weightKg >= kg - 1e-9);
  const best = enough.length ? Math.max(...enough.map((s) => s.reps)) : null;
  const heaviest = sets.length ? Math.max(...sets.map((s) => s.weightKg)) : null;
  const w = (n: number) => `${loadText(n, unit, t)} ${unit}`;
  const step = `${String(increment).replace('.', t.common.decimal)} ${unit}`;
  const more = goal && best !== null ? goal.sec - best : null;
  return (
    <>
      <Txt variant="subheading">{k.targetTime}</Txt>
      <BigStepField
        value={time}
        onChangeText={onTime}
        onBlur={() => onTime(holdText(time))}
        less={k.less(formatSeconds(TIME_STEP))}
        more={k.more(formatSeconds(TIME_STEP))}
        onStep={(sign) => onTime(stepHold(time, best === null ? FIRST_TIME : best + TIME_STEP, sign))}
        keyboardType="decimal-pad"
        placeholder={formatClock(best ?? FIRST_TIME)}
        accessibilityLabel={k.targetTime}
      />
      {withLoad ? (
        <View style={{ gap: space.md }}>
          <Txt variant="subheading">{k.withLoad(unit)}</Txt>
          <BigStepField
            value={load}
            onChangeText={onLoad}
            less={k.less(step)}
            more={k.more(step)}
            onStep={(sign) =>
              onLoad(stepText(load, heaviest === null ? null : fromKg(heaviest, unit), sign * increment, 0, t))
            }
            keyboardType="decimal-pad"
            placeholder="0"
            accessibilityLabel={k.withLoad(unit)}
          />
        </View>
      ) : null}
      {more !== null && more > 0 ? <Txt style={{ fontWeight: '600' }}>{k.beats(formatSeconds(more))}</Txt> : null}
      <Txt variant="small" muted>
        {kg > 0 ? k.howHeldWith(w(kg)) : k.howHeld}
        {best === null ? '' : k.longest(formatClock(best))}
        {withLoad && kg === 0 ? k.anyLoad : ''}
        {withLoad && variant.dumbbellPair ? k.perDumbbell : ''}
      </Txt>
      {more !== null && more <= 0 ? <Warning>{k.alreadyHeld}</Warning> : null}
    </>
  );
}
