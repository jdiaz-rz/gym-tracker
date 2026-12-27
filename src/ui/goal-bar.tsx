// Una meta: cuánto se levanta ya, cuánto falta y si va a tiempo. Con barra se dibuja con sus discos; lo demás, en una
// línea que se llena.
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import type { GoalView } from '@/db/progress';
import { isAssisted } from '@/domain/catalog';
import { fullDayMonth, loadText } from '@/domain/logging';
import { type GoalPlates, type PlateSetup, barOf, goalPlates } from '@/domain/plates';
import { goalEnds, goalStatus } from '@/domain/records';
import { formatClock } from '@/domain/rest';
import { formatSeconds } from '@/domain/timed';
import { fromKg } from '@/domain/units';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { LoadedBar } from '@/ui/loaded-bar';
import { Txt } from '@/ui/primitives';

/** Los discos con que se dibuja una meta, o null si no lleva barra o no se sabe cuánto pesa. */
export function drawingOf({ goal, variant, current }: GoalView, setup: PlateSetup | null): GoalPlates | null {
  const bar = setup && barOf(setup, variant);
  if (typeof bar !== 'number' || goal.time || isAssisted(variant)) return null;
  const load = (kg: number) => Math.round(fromKg(kg, variant.unit) * 100) / 100;
  return goalPlates(load(current), load(goal.targetKg), bar, setup!.plates[variant.unit]);
}

/** Cómo se dice una meta: un punto del camino, a dónde llega, y el ejercicio con el peso que pide aguantar. */
export function goalWords({ goal, variant, exercise }: GoalView, t: Dict) {
  const w = (kg: number) => `${loadText(kg, variant.unit, t)} ${variant.unit}`;
  const at = (n: number) => (goal.time ? formatClock(Math.round(n)) : w(n));
  const target = isAssisted(variant) ? t.assisted.help(w(goal.targetKg)) : at(goalEnds(goal).target);
  const name = goal.time && goal.targetKg > 0 ? t.progress.goal.named(exercise.name, w(goal.targetKg)) : exercise.name;
  return { w, at, target, name };
}

type Props = {
  view: GoalView;
  today: string;
  setup: PlateSetup | null;
  /** La primera de una lista no lleva raya arriba. */
  first?: boolean;
  onPress: () => void;
};

export function GoalBar({ view, today, setup, first, onPress }: Props) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.goal;
  const { goal, exercise, variant, current, reachedOn } = view;
  const unit = variant.unit;
  const { w, at, target, name } = goalWords(view, t);
  const assisted = isAssisted(variant);
  // Lo que falta: "45 s", no "0:45".
  const gap = (n: number) => (goal.time ? formatSeconds(Math.ceil(n)) : w(n));
  const s = goalStatus(goal, current, today, assisted);
  const done = s.state === 'lograda';
  const left = gap(Math.abs(goalEnds(goal).target - current));
  const days = t.common.days(s.daysLeft ?? 0);
  const pace =
    s.state === 'vencida'
      ? k.expired(fullDayMonth(goal.deadline!, today, t))
      : s.state === 'atrasado'
        ? k.behind(gap(s.behind), days)
        : s.state === 'a_tiempo'
          ? k.onTime(days)
          : null;
  const late = s.state === 'atrasado' || s.state === 'vencida';
  const doneText = reachedOn ? k.doneOn(fullDayMonth(reachedOn, today, t)) : k.done;
  const leftText = assisted ? t.assisted.goal.left(left) : k.left(left);
  const named = !assisted
    ? name
    : goal.targetKg > 0
      ? t.assisted.goal.withHelp(exercise.name, target)
      : t.assisted.goal.noHelp(exercise.name);
  const status = done ? doneText : [leftText, pace].filter(Boolean).join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={k.a11y(name, at(current), target, status)}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingTop: first ? space.xs : space.lg,
        paddingBottom: space.lg,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      {done ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Icon name="cup" size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading">{name}</Txt>
            <Txt variant="small" muted>
              {doneText}
            </Txt>
          </View>
          <Txt variant="subheading">{target}</Txt>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading">{named}</Txt>
              <Txt variant="small" muted>
                {variant.name}
                {goal.deadline ? `, ${k.before(fullDayMonth(goal.deadline, today, t))}` : ''}
              </Txt>
            </View>
            {assisted ? null : (
              <Txt variant="number" style={{ fontSize: 26, lineHeight: 30, letterSpacing: -0.5, maxWidth: '58%' }}>
                {goal.time ? at(current) : loadText(current, unit, t)}
                <Txt muted style={{ letterSpacing: 0 }}>
                  {'  '}
                  {k.of(target)}
                </Txt>
              </Txt>
            )}
          </View>
          <Progress view={view} drawing={drawingOf(view, setup)} expected={s.expected} progress={s.progress} />
          {assisted ? (
            <View style={{ flexDirection: 'row', marginBottom: space.md }}>
              <Mark top={t.assisted.goal.started} below={t.assisted.goal.startedWith(w(goal.startKg))} />
              <Mark strong top={t.assisted.goal.now} below={w(current)} align="center" />
              <Mark
                top={t.assisted.goal.goal}
                below={goal.targetKg > 0 ? w(goal.targetKg) : t.assisted.none}
                align="right"
              />
            </View>
          ) : null}
          <Txt style={{ textAlign: 'center', fontWeight: '600' }}>{leftText}</Txt>
          {pace ? (
            <View
              style={{ marginTop: 2, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
              {late ? <Icon name="urgent" size={18} color={c.warning} mono /> : null}
              <Txt variant="small" style={{ flexShrink: 1, color: late ? c.warning : c.textMuted }}>
                {pace}
              </Txt>
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

function Progress({
  view: { goal, variant, current },
  drawing,
  expected,
  progress,
}: {
  view: GoalView;
  drawing: GoalPlates | null;
  expected: number | null;
  progress: number;
}) {
  const c = useTheme();
  const t = useT();
  const w = (kg: number) => `${loadText(kg, variant.unit, t)} ${variant.unit}`;
  if (drawing) {
    return (
      <View style={{ marginTop: space.sm, marginBottom: space.xs }}>
        <LoadedBar
          {...drawing}
          unit={variant.unit}
          label={t.progress.goal.bar(w(current), w(goal.targetKg - current))}
        />
      </View>
    );
  }
  // La línea va de 0 a la meta, en kg o en segundos (85 de 100 kg se ve al 85 %); la rayita marca dónde debería ir hoy.
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const assisted = isAssisted(variant);
  // En máquina asistida la ayuda va bajando: la línea es cuánto del camino lleva desde donde empezó.
  const path = Math.max(1e-9, goal.startKg - goal.targetKg);
  const along = (kg: number) => clamp(assisted ? (goal.startKg - kg) / path : kg / goalEnds(goal).target);
  const filled = assisted ? progress : along(current);
  return (
    <View
      style={{
        height: 10,
        marginTop: 14,
        marginBottom: 10,
        borderRadius: 5,
        backgroundColor: c.border,
        overflow: 'hidden',
      }}>
      <View
        style={{
          width: `${Math.round(filled * 100)}%`,
          height: '100%',
          borderRadius: 5,
          backgroundColor: c.accentBright,
        }}
      />
      {expected === null ? null : (
        <View
          style={{
            position: 'absolute',
            left: `${along(expected) * 100}%`,
            top: 0,
            bottom: 0,
            width: 2,
            marginLeft: -1,
            backgroundColor: c.text,
          }}
        />
      )}
    </View>
  );
}

/** De dónde salió, dónde va o a dónde quiere llegar, bajo la línea de una máquina asistida. */
function Mark({
  top,
  below,
  strong,
  align = 'left',
}: {
  top: string;
  below: string;
  strong?: boolean;
  align?: 'left' | 'center' | 'right';
}) {
  return (
    <Txt
      variant="small"
      muted={!strong}
      style={{ flex: 1, textAlign: align, fontWeight: strong ? '600' : '400' }}>{`${top}\n${below}`}</Txt>
  );
}
