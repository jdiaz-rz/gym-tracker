// Una meta de tiempo: cuánto se quiere aguantar y, si el ejercicio lleva peso, con cuánto.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { Variant } from '@/domain/catalog';
import { loadText, parseLoad, stepText } from '@/domain/logging';
import type { HistSet } from '@/domain/records';
import { formatClock } from '@/domain/rest';
import { TIME_STEP, formatSeconds, holdText, parseHold, stepHold } from '@/domain/timed';
import { fromKg, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { BigStepField } from '@/ui/fields';
import { Warning } from '@/ui/pieces';
import { Txt, withTypeface } from '@/ui/primitives';

/** Lo que se propone con el primer + si todavía no hay series. */
const FIRST_TIME = 60;

/** Lo escrito, en segundos y kg; null mientras no se entienda. Sin peso escrito vale cualquiera. */
export function readTimeGoal(time: string, load: string, unit: Variant['unit']): { sec: number; kg: number } | null {
  const sec = parseHold(time);
  const weight = load.trim() ? parseLoad(load) : 0;
  return sec === null || weight === null ? null : { sec, kg: toKg(weight, unit) };
}

const SIZE = 236;
const LINE = 16;
const LENGTH = Math.PI * (SIZE - LINE);

/** El aro de una meta: lo lleno es lo que ya se aguanta. */
function GoalRing({ share, children }: { share: number; children: ReactNode }) {
  const c = useTheme();
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: (SIZE - LINE) / 2, fill: 'none', strokeWidth: LINE } as const;
  return (
    <View style={{ width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg aria-hidden width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle {...circle} stroke={c.tone('#262626')} />
        {share > 0 ? <Circle {...circle} stroke={c.accentBright} strokeDasharray={[LENGTH * share, LENGTH]} /> : null}
      </Svg>
      {children}
    </View>
  );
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
  const c = useTheme();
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
      <GoalRing share={goal && best !== null ? Math.min(1, best / goal.sec) : 0}>
        <Txt variant="small" muted>
          {k.wantHold}
        </Txt>
        <Input
          value={time}
          onChangeText={onTime}
          onBlur={() => onTime(holdText(time))}
          keyboardType="decimal-pad"
          placeholder={formatClock(best ?? FIRST_TIME)}
          placeholderTextColor={c.textFaint}
          accessibilityLabel={k.targetTime}
          style={withTypeface(
            {
              width: 190,
              height: 70,
              padding: 0,
              color: c.text,
              fontSize: 58,
              letterSpacing: -1.2,
              textAlign: 'center',
            },
            600,
            118,
          )}
        />
        <Txt style={{ minHeight: 21, color: c.textSoft }}>
          {more !== null && more > 0 ? k.beyond(formatSeconds(more)) : ''}
        </Txt>
      </GoalRing>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {([-1, 1] as const).map((sign) => (
          <Pressable
            key={sign}
            accessibilityRole="button"
            accessibilityLabel={(sign < 0 ? k.less : k.more)(formatSeconds(TIME_STEP))}
            onPress={() => onTime(stepHold(time, best === null ? FIRST_TIME : best + TIME_STEP, sign))}
            style={({ pressed }) => ({
              flex: 1,
              height: 56,
              borderRadius: 16,
              backgroundColor: pressed ? c.border : c.control,
              alignItems: 'center',
              justifyContent: 'center',
            })}>
            <Txt variant="subheading">{`${sign < 0 ? '−' : '+'}${formatSeconds(TIME_STEP)}`}</Txt>
          </Pressable>
        ))}
      </View>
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
