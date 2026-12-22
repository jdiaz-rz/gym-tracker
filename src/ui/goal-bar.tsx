// Barra de una meta: carga levantada contra la meta, la marca de dónde debería ir hoy y si va a tiempo.
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { GoalView } from '@/db/progress';
import { isAssisted } from '@/domain/catalog';
import { loadText, shortDate } from '@/domain/logging';
import { goalStatus } from '@/domain/records';
import { radius, space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';

export function GoalBar({ view, today, onPress }: { view: GoalView; today: string; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.goal;
  const { goal, exercise, variant, currentKg, reachedOn } = view;
  const unit = variant.unit;
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  const assisted = isAssisted(variant);
  const s = goalStatus(goal, currentKg, today, assisted);
  // La barra va de 0 a la meta (85 de 100 kg se ve al 85 %); la rayita marca dónde debería ir hoy.
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // En máquina asistida la ayuda va bajando: la barra es cuánto del camino lleva desde donde empezó.
  const path = Math.max(1e-9, goal.startKg - goal.targetKg);
  const along = (kg: number) => clamp(assisted ? (goal.startKg - kg) / path : kg / goal.targetKg);
  const filled = assisted ? s.progress : along(currentKg);
  const expected = s.expectedKg === null ? null : along(s.expectedKg);
  const target = assisted ? t.assisted.help(w(goal.targetKg)) : w(goal.targetKg);

  const left = s.daysLeft ?? 0;
  const status =
    s.state === 'lograda'
      ? k.reached(reachedOn ? shortDate(reachedOn, t) : null)
      : s.state === 'sin_fecha'
        ? k.leftNoDate(w(Math.abs(goal.targetKg - currentKg)))
        : s.state === 'vencida'
          ? k.expired(shortDate(goal.deadline!, t))
          : s.state === 'atrasado'
            ? k.behind(w(s.behindKg), t.common.days(left))
            : k.onTime(t.common.days(left));
  const statusColor = s.state === 'atrasado' || s.state === 'vencida' ? c.warning : c.textMuted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={k.a11y(exercise.name, w(currentKg), target, status)}
      onPress={onPress}>
      {({ pressed }) => (
        <Card style={{ padding: space.lg, gap: space.sm, opacity: pressed ? 0.75 : 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
            <Txt style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>
              {exercise.name}
              <Txt variant="small" muted>
                {'  '}
                {variant.name}
              </Txt>
            </Txt>
            <Txt style={{ fontWeight: '700' }}>
              {loadText(currentKg, unit, t)}
              <Txt variant="small" muted>
                {' '}
                {k.of(target)}
              </Txt>
            </Txt>
          </View>
          <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.round(filled * 100)}%`,
                height: '100%',
                borderRadius: radius.pill,
                backgroundColor: c.accent,
              }}
            />
            {s.state === 'lograda' || expected === null ? null : (
              <View
                style={{
                  position: 'absolute',
                  left: `${expected * 100}%`,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  marginLeft: -1,
                  backgroundColor: c.text,
                }}
              />
            )}
          </View>
          <Txt variant="small" style={{ color: statusColor }}>
            {status}
          </Txt>
        </Card>
      )}
    </Pressable>
  );
}
